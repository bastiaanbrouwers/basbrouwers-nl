# basbrouwers.nl

Photography site of Bas Brouwers: travel, portraits, small events, workshops and photo walks. No weddings. Sister site of bas.plus (design work), same design system in a light theme.

## Stack

- Astro, static output. Hosted on Cloudflare Workers static assets (`wrangler.jsonc` serves `./dist`).
- Cloudflare builds on every push to `main`: build command `npm run build`, deploy command `npx wrangler deploy`.
- Domain basbrouwers.nl is registered at TransIP. DNS moves to Cloudflare (nameservers), same as bas.plus.

## Photos

- Originals live in `public/photos/<project>/`. Export from Lightroom as JPG, long edge 2400 px, quality around 80, sRGB. About 0.5 to 1 MB each.
- `scripts/optimise-photos.mjs` runs before every build and writes WebP versions (640, 1280, 2400 px) to `public/photos/_w/` plus sizes to `src/data/photos.json`. Both are generated, not committed.
- Lightroom share links are not used as image hosting. Share pages are rendered by JavaScript and their image URLs are tied to an edit revision and an Adobe key, so they can change or stop working.
- If the library grows past a few hundred photos, move originals to a Cloudflare R2 bucket.

## Content

- One markdown file per project in `src/content/projects/<slug>.md`. URL: `/work/<slug>/`.
- Frontmatter: title, place, year, intro, cover, order, featured (photos for the homepage selection), photos (src + alt, in display order).
- `PhotoGrid` keeps every photo at its own shape (justified rows) and opens a full-screen viewer.

## Design

- Light version of bas.plus: paper `#f4f3ef`, ink `#0c0c0b`, ink at 55% for body copy, green `#00ff77` for selection only.
- Manrope and DM Mono 300. Same type scale, 8-column grid with column lines, dot labels with a rule, square outline buttons with ↗.

## Writing rules

- Short sentences. British spelling. Lowercase labels and headings where bas.plus has them.
- No em dashes, semicolons, emojis or asterisks. No hook openers.
- Never use: Additionally, Consequently, Hence, However, Moreover, Thus, Adept, Commendable, Dynamic, Exemplary, Innovative, Invaluable, Robust, Vibrant, Aligns, Augment, Facilitate, Maximize, Utilize.
