import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://basbrouwers.nl',
  output: 'static',
  build: { format: 'directory' },
});
