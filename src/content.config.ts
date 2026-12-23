import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const projects = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/projects' }),
  schema: z.object({
    title: z.string(),
    place: z.string().optional(),
    year: z.string().optional(),
    intro: z.string().optional(),
    cover: z.string().optional(),
    // CSS object-position for the cover crop, e.g. bottom, top, 30% 70%
    coverPosition: z.string().optional(),
    order: z.number().default(99),
    // Shown on the homepage selection
    featured: z.array(z.string()).default([]),
    // Filled by the Lightroom sync when the project is in lightroom.json
    photos: z.array(z.object({ src: z.string(), alt: z.string() })).default([]),
  }),
});

export const collections = { projects };
