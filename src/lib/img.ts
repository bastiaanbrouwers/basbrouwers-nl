// Turns an original photo path (/photos/<project>/<file>.jpg) into WebP sources.
// The variants come from scripts/optimise-photos.mjs, which runs before every build.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

type Entry = { width: number; height: number; color?: string; variants: { w: number; path: string }[] };

let manifest: Record<string, Entry> | null = null;
function load(): Record<string, Entry> {
  if (manifest) return manifest;
  const p = join(process.cwd(), 'src/data/photos.json');
  manifest = existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : {};
  return manifest!;
}

export interface Photo {
  src: string;
  srcset?: string;
  full: string;
  width: number;
  height: number;
  color?: string;
}

export function photo(src: string): Photo {
  const e = load()[src];
  if (!e || e.variants.length === 0) return { src, full: src, width: 3, height: 2 };
  const v = e.variants;
  const mid = v.find((x) => x.w >= 1280) ?? v[v.length - 1];
  return {
    src: mid.path,
    srcset: v.map((x) => `${x.path} ${x.w}w`).join(', '),
    full: v[v.length - 1].path,
    width: e.width,
    height: e.height,
    color: e.color,
  };
}
