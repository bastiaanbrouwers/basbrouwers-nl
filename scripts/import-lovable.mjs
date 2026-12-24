// One-off: copy the images from the old Lovable workshop page into public/photos/workshops/.
// Runs on GitHub (the workspace can't reach lovable.app). Remove with its workflow afterwards.
import { mkdirSync, writeFileSync, appendFileSync } from 'node:fs';
import { join } from 'node:path';
const BASE = 'https://craft-of-photography.lovable.app';
const out = join(new URL('..', import.meta.url).pathname, 'public/photos/workshops');
mkdirSync(out, { recursive: true });
const html = await (await fetch(BASE + '/')).text();
const files = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+\.(?:js|css))"/g)].map((m) => m[1]);
const urls = new Set();
for (const f of files) {
  const t = await (await fetch(BASE + f)).text();
  for (const m of t.matchAll(/["'(]((?:https?:\/\/[^"'()\s]+|\/[^"'()\s]*?)\.(?:jpe?g|png|webp|avif))["')]/gi)) urls.add(m[1]);
}
const log = [`bundles: ${files.join(', ')}`, `images found: ${urls.size}`];
let n = 0;
for (const u of urls) {
  const url = u.startsWith('http') ? u : BASE + (u.startsWith('/') ? u : '/' + u);
  if (/lovable\.dev\/opengraph|favicon|placeholder/i.test(url)) continue;
  const res = await fetch(url);
  if (!res.ok) { log.push(`skip ${res.status} ${url}`); continue; }
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 20000) { log.push(`skip small ${url}`); continue; }
  const name = url.split('/').pop().split('?')[0].replace(/-[A-Za-z0-9_]{8}(?=\.)/, '');
  writeFileSync(join(out, name), buf);
  log.push(`saved ${name} (${Math.round(buf.length / 1024)} KB)`);
  n++;
}
log.push(`${n} images saved`);
for (const l of log) console.log(`::notice::${l}`);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, log.map((l) => `- ${l}`).join('\n') + '\n');
