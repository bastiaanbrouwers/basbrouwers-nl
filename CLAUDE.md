# basbrouwers.nl

Photography site of Bas Brouwers: travel, portraits, small events, workshops and photo walks. No weddings. Sister site of bas.plus (design work), same design system in a light theme.

## Stack

- Astro, static output. Hosted on Cloudflare Workers static assets (`wrangler.jsonc` serves `./dist`).
- Cloudflare builds on every push to `main`: build command `npm run build`, deploy command `npx wrangler deploy`.
- Domain basbrouwers.nl is registered at TransIP. DNS moves to Cloudflare (nameservers), same as bas.plus.

## Photos

- Photos come from public Lightroom albums. `lightroom.json` lists the album links (short adobe.ly links work). Each album becomes a project at `/work/<album-name>/`, in that order. `dryRun: true` only lists the albums. `maxPerAlbum` caps the photos per album. `.github/workflows/lightroom-sync.yml` runs every three hours (and on demand) with `scripts/sync-lightroom.mjs`: it downloads new or re-edited photos at web size to `public/photos/<project>/<asset-id>.jpg`, removes photos that left the album, and writes the album order and captions to `src/data/lightroom/<project>.json`. Bas only works in Lightroom.
- The sync uses the public endpoints Lightroom's share viewer uses (photos.adobe.io, key `LightroomMobileWeb1`). Undocumented: if Adobe changes them, the sync fails and the site keeps its last photos.
- A project without an album can list photos in its own frontmatter instead, with files in `public/photos/<project>/`.
- `scripts/optimise-photos.mjs` runs before every build and writes WebP versions (640, 1280, 2400 px) to `public/photos/_w/` plus sizes to `src/data/photos.json`. Both are generated, not committed.
- The site never loads images from Adobe. Visitors get WebP copies served by Cloudflare.
- If the library grows past a few hundred photos, move originals to a Cloudflare R2 bucket.

## Content

- Projects come from `src/data/lightroom/albums.json` (written by the sync). An optional `src/content/projects/<slug>.md` adds title, place, year, intro, cover and featured. `src/lib/projects.ts` merges the two.
- Frontmatter: title, place, year, intro, cover (optional, defaults to the first photo), order, featured (optional photo paths for the homepage, defaults to the first six), photos (only for projects without a Lightroom album).
- `PhotoGrid` keeps every photo at its own shape (justified rows) and opens a full-screen viewer.

## Homepage

- Full-screen slideshow of every synced photo in random order, 3 seconds each, no repeats until all have shown. Each photo sits like a print with a wide border in the paper colour.
- The page background changes with each photo to a saturated colour taken from it. `scripts/optimise-photos.mjs` works this out per photo (hue from the most colourful pixels, kept mid-dark for white type) and stores it as `color` in `src/data/photos.json`. Near-grey photos get a warm dark grey.
- White type, centred vertically: "bas brouwers" large, "photographer" smaller with the pill buttons (PROJECTS, WORKSHOPS, ABOUT) right after it. Type fades to 30% after 3 seconds, back to full while hovering the buttons. Pills: uppercase mono, rounded, thin white outline, background blur.
- No menu or footer on this page. The projects list lives at /work/.

## Design

- Light version of bas.plus: paper `#f4f3ef`, ink `#0c0c0b`, ink at 55% for body copy, green `#00ff77` for selection only.
- Manrope and DM Mono 300. Same type scale, 8-column grid with column lines, dot labels with a rule, square outline buttons with ↗.

## Writing rules

- Short sentences. British spelling. Lowercase labels and headings where bas.plus has them.
- No em dashes, semicolons, emojis or asterisks. No hook openers.
- Never use: Additionally, Consequently, Hence, However, Moreover, Thus, Adept, Commendable, Dynamic, Exemplary, Innovative, Invaluable, Robust, Vibrant, Aligns, Augment, Facilitate, Maximize, Utilize.
