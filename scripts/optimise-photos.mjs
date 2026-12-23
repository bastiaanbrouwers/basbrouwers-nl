// Runs before every build. Originals in public/photos stay untouched.
// For each original it writes WebP versions to public/photos/_w/ (640, 1280 and 2400 px
// wide, never upscaled) and records sizes in src/data/photos.json. Templates read that
// file through src/lib/img.ts for src, srcset, width and height.
// Skips work when the output is newer than the original, so local builds stay quick.
import { readdirSync, statSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, relative, dirname, extname } from 'node:path';
import sharp from 'sharp';

const root = new URL('..', import.meta.url).pathname;
const base = join(root, 'public/photos');
const outBase = join(base, '_w');
const WIDTHS = [640, 1280, 2400];

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (p === outBase) continue;
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(jpe?g|png|webp)$/i.test(name)) out.push(p);
  }
  return out;
}
const fresh = (out, src) => existsSync(out) && statSync(out).mtimeMs >= statSync(src).mtimeMs;

// A saturated background colour per photo, from its dominant colour. Kept mid-dark so
// white type stays readable on it.
async function tone(src) {
  // Average hue weighted by how colourful each pixel is, so grey skies and shadows
  // don't decide the colour. Near-grey photos get a warm dark grey.
  const { data } = await sharp(src).resize(40, 40, { fit: 'inside' }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  let x = 0, y = 0, w = 0, lsum = 0, n = 0;
  for (let i = 0; i < data.length; i += 3) {
    const r = data[i] / 255, g = data[i + 1] / 255, b = data[i + 2] / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), c = max - min;
    const l = (max + min) / 2;
    lsum += l; n++;
    if (c < 0.06) continue;
    let h = max === r ? ((g - b) / c) % 6 : max === g ? (b - r) / c + 2 : (r - g) / c + 4;
    h *= Math.PI / 3;
    x += Math.cos(h) * c; y += Math.sin(h) * c; w += c;
  }
  const strength = Math.hypot(x, y) / n;
  if (strength < 0.03) return '#57534d';
  let h = Math.atan2(y, x) / (2 * Math.PI); if (h < 0) h += 1;
  const s = Math.min(0.72, 0.42 + strength * 2);
  const l = Math.min(0.42, Math.max(0.3, lsum / n * 0.8));
  const f = (k0) => {
    const k = (k0 + h * 12) % 12, a = s * Math.min(l, 1 - l);
    return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))));
  };
  return '#' + [f(0), f(8), f(4)].map((v) => v.toString(16).padStart(2, '0')).join('');
}

const manifest = {};
const files = existsSync(base) ? walk(base) : [];
let made = 0;

for (const src of files) {
  const rel = relative(base, src);
  const stem = rel.slice(0, -extname(rel).length);
  // rotate() applies the camera's EXIF orientation, so portrait shots stay portrait.
  const meta = await sharp(src).rotate().metadata();
  const portrait = meta.orientation && meta.orientation >= 5;
  const width = portrait ? meta.height : meta.width;
  const height = portrait ? meta.width : meta.height;
  const entry = { width, height, color: await tone(src), variants: [] };
  const widths = [...new Set(WIDTHS.filter((w) => w < width).concat(Math.min(width, WIDTHS.at(-1))))];
  for (const w of widths) {
    const out = join(outBase, `${stem}-${w}.webp`);
    if (!fresh(out, src)) {
      mkdirSync(dirname(out), { recursive: true });
      await sharp(src).rotate().resize({ width: w, withoutEnlargement: true }).webp({ quality: 80 }).toFile(out);
      made++;
    }
    entry.variants.push({ w, path: `/photos/_w/${stem}-${w}.webp` });
  }
  manifest[`/photos/${rel}`] = entry;
}

mkdirSync(join(root, 'src/data'), { recursive: true });
const sorted = Object.fromEntries(Object.entries(manifest).sort(([a], [b]) => a.localeCompare(b)));
writeFileSync(join(root, 'src/data/photos.json'), JSON.stringify(sorted, null, 2) + '\n');
console.log(`photos: ${files.length} originals, ${made} variants written`);
