// The site's projects: one per Lightroom album in lightroom.json (via src/data/lightroom/albums.json),
// in that order. A markdown file in src/content/projects/<slug>.md can add an intro, place and year.
// Projects without an album come from their markdown file alone.
import { getCollection } from 'astro:content';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export type Photo = { src: string; alt: string };
export type Project = {
  slug: string;
  title: string;
  place: string;
  year: string;
  intro: string;
  photos: Photo[];
  cover?: string;
  coverPosition: string;
  featured: Photo[];
};

const readJSON = <T>(p: string, fallback: T): T => (existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : fallback);

export async function getProjects(): Promise<Project[]> {
  const dir = join(process.cwd(), 'src/data/lightroom');
  const albums = readJSON<{ slug: string; name: string }[]>(join(dir, 'albums.json'), []);
  const md = await getCollection('projects');
  const bySlug = new Map(md.map((m) => [m.id, m.data]));
  const out: Project[] = [];

  const build = (slug: string, name: string, photos: Photo[]): Project => {
    const d = bySlug.get(slug);
    const withAlt = photos.map((p) => ({ src: p.src, alt: p.alt || d?.title || name }));
    const cover = d?.cover && withAlt.some((p) => p.src === d.cover) ? d.cover : withAlt[0]?.src;
    const picked = (d?.featured || []).map((s) => withAlt.find((p) => p.src === s)).filter(Boolean) as Photo[];
    return {
      slug,
      title: d?.title || name,
      place: d?.place || name,
      year: d?.year || '',
      intro: d?.intro || '',
      photos: withAlt,
      cover,
      coverPosition: d?.coverPosition || 'center',
      featured: picked.length ? picked : withAlt.slice(0, 3),
    };
  };

  for (const a of albums) out.push(build(a.slug, a.name, readJSON<Photo[]>(join(dir, `${a.slug}.json`), [])));
  for (const m of md.sort((a, b) => a.data.order - b.data.order)) {
    if (albums.some((a) => a.slug === m.id)) continue;
    if (m.data.photos.length) out.push(build(m.id, m.data.title, m.data.photos));
  }
  return out;
}
