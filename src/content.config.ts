import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const projects = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/projects' }),
  schema: z.object({
    title: z.string(),
    place: z.string(),
    year: z.string(),
    intro: z.string(),
    cover: z.string(),
    order: z.number().default(99),
    // Shown on the homepage selection
    featured: z.array(z.string()).default([]),
    photos: z.array(z.object({ src: z.string(), alt: z.string() })),
  }),
});

export const collections = { projects };
