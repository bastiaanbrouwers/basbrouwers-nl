// Lightroom → site photo sync. Run by .github/workflows/lightroom-sync.yml.
//
// lightroom.json maps each project slug to a public Lightroom album link.
// For every album it lists the photos in album order, downloads new or re-edited ones
// at web size into public/photos/<project>/<asset-id>.jpg, removes photos that left the
// album, and writes the order and captions to src/data/lightroom/<project>.json.
//
// This uses the same public endpoints Lightroom's own share viewer uses. Adobe does not
// document them, so if they change the sync fails and the site keeps its last photos.
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, unlinkSync, appendFileSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const KEY = 'LightroomMobileWeb1';
const API = 'https://photos.adobe.io';
const SIZES = ['2560', '2048', '1280'];
const STATE_FILE = join(root, 'scripts/lightroom-state.json');
const log = [];
const note = (m) => { console.log(m); log.push(m); };
const fail = (m) => { console.log(`::error::${m}`); log.push(`ERROR ${m}`); };

async function getJSON(url) {
  const res = await fetch(url, { headers: { 'X-API-Key': KEY } });
  const text = await res.text();
  if (!res.ok) throw new Error(`${res.status} ${url.replace(API, '')} ${text.slice(0, 200)}`);
  return JSON.parse(text.replace(/^\s*while\s*\(\s*1\s*\)\s*\{\s*\}\s*/, ''));
}

async function findSpace(shareUrl) {
  const shareId = shareUrl.split('/shares/')[1]?.replace(/[^a-f0-9]/g, '');
  const html = await (await fetch(shareUrl)).text();
  const space = html.match(/photos\.adobe\.io\/v2\/spaces\/([a-f0-9]{32})/)?.[1] || shareId;
  const album = html.match(/albums\/([a-f0-9]{32})/)?.[1] || null;
  return { space, album };
}

async function listAssets(space, albumHint) {
  let album = albumHint;
  if (!album) {
    const albums = await getJSON(`${API}/v2/spaces/${space}/albums`);
    const list = albums.resources || [];
    note(`space ${space}: ${list.length} album(s) ${list.map((a) => a.payload?.name).join(', ')}`);
    album = list[0]?.id;
  }
  if (!album) throw new Error('no album found in the share');
  const out = [];
  let url = `${API}/v2/spaces/${space}/albums/${album}/assets?embed=asset&subtype=image&limit=500`;
  while (url) {
    const page = await getJSON(url);
    for (const r of page.resources || []) out.push(r.asset || r);
    const next = page.links?.next?.href;
    url = next ? (next.startsWith("http") ? next : `${API}/v2/spaces/${space}/${next.replace(/^\//, "")}`) : null;
  }
  return out;
}

async function download(space, id) {
  for (const s of SIZES) {
    const res = await fetch(`${API}/v2/spaces/${space}/assets/${id}/renditions/${s}`, { headers: { 'X-API-Key': KEY } });
    if (res.ok && (res.headers.get('content-type') || '').startsWith('image/')) return { buf: Buffer.from(await res.arrayBuffer()), size: s };
  }
  return null;
}

const config = JSON.parse(readFileSync(join(root, 'lightroom.json'), 'utf8'));
const state = existsSync(STATE_FILE) ? JSON.parse(readFileSync(STATE_FILE, 'utf8')) : {};
let changed = 0;
let errors = 0;

for (const [project, shareUrl] of Object.entries(config)) {
  if (project.startsWith("/")) continue;
  try {
    const { space, album } = await findSpace(shareUrl);
    const assets = await listAssets(space, album);
    note(`${project}: ${assets.length} photos in the album`);
    const dir = join(root, 'public/photos', project);
    mkdirSync(dir, { recursive: true });
    const keep = new Set();
    const order = [];
    for (const a of assets) {
      const file = `${a.id}.jpg`;
      keep.add(file);
      const p = a.payload || {};
      const rev = p.develop?.croppedWidth + ':' + (a.updated || p.userUpdated || p.develop?.xmpCameraRaw || '');
      const out = join(dir, file);
      if (!existsSync(out) || state[a.id] !== rev) {
        const got = await download(space, a.id);
        if (!got) { fail(`${project}: could not download ${p.importSource?.fileName || a.id}`); errors++; continue; }
        writeFileSync(out, got.buf);
        state[a.id] = rev;
        changed++;
      }
      order.push({ src: `/photos/${project}/${file}`, alt: p.xmp?.dc?.description || p.xmp?.dc?.title || p.importSource?.fileName?.replace(/\.[^.]+$/, '') || '' });
    }
    for (const f of readdirSync(dir)) if (/^[a-f0-9]{32}\.jpg$/.test(f) && !keep.has(f)) { unlinkSync(join(dir, f)); changed++; }
    mkdirSync(join(root, 'src/data/lightroom'), { recursive: true });
    writeFileSync(join(root, 'src/data/lightroom', `${project}.json`), JSON.stringify(order, null, 2) + '\n');
  } catch (e) {
    fail(`${project}: ${e.message}`);
    errors++;
  }
}

writeFileSync(STATE_FILE, JSON.stringify(state, null, 2) + '\n');
note(`${changed} photo file(s) changed.`);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## Lightroom sync\n\n${log.map((l) => `- ${l}`).join('\n')}\n`);
for (const l of log.slice(0, 8)) if (!l.startsWith('ERROR')) console.log(`::notice::${l}`);
if (errors) process.exit(1);
