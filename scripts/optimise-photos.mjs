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
  const entry = { width, height, variants: [] };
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
