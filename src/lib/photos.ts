// Photos for a project: from the Lightroom sync when it has run (src/data/lightroom/<slug>.json),
// otherwise from the project's own frontmatter.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

type P = { src: string; alt: string };
type Project = { id: string; data: { title: string; cover?: string; featured: string[]; photos: P[] } };

export function projectPhotos(p: Project): P[] {
  const f = join(process.cwd(), 'src/data/lightroom', `${p.id}.json`);
  if (existsSync(f)) {
    const list = JSON.parse(readFileSync(f, 'utf8')) as P[];
    if (list.length) return list.map((x) => ({ src: x.src, alt: x.alt || p.data.title }));
  }
  return p.data.photos;
}
export const projectCover = (p: Project) => p.data.cover && projectPhotos(p).some((x) => x.src === p.data.cover) ? p.data.cover : projectPhotos(p)[0]?.src;
export function projectFeatured(p: Project): P[] {
  const all = projectPhotos(p);
  const picked = p.data.featured.map((s) => all.find((x) => x.src === s)).filter(Boolean) as P[];
  return picked.length ? picked : all.slice(0, 6);
}
