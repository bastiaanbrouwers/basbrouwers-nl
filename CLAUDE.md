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
- Frontmatter: title, place, year, intro, cover (optional, defaults to the first photo), coverPosition (optional crop anchor for the cover tile, e.g. bottom), order, featured (optional photo paths for the homepage, defaults to the first six), photos (only for projects without a Lightroom album).

## Homepage

- Full-screen slideshow of every synced photo in random order, 3 seconds each, no repeats until all have shown. Each photo sits large, like a print with a wide border in the paper colour.
- The page background changes with each photo to a saturated colour taken from it. `scripts/optimise-photos.mjs` works this out per photo (hue from the most colourful pixels, kept mid-dark for white type) and stores it as `color` in `src/data/photos.json`. Near-grey photos get a warm dark grey.
- "bas brouwers / photographer" in large white type, both lines the same size, centred vertically, with the pill buttons (PROJECTS, WORKSHOPS, ABOUT) at the end of the second line. Type fades to 30% after 3 seconds.

## Every other page

- Same look as the homepage: coloured background, white type, photos first. Project pages take the colour of their cover photo. Other pages use a warm dark grey (`--bg` default in `Base.astro`).
- `Header.astro`: the name small at the top left, two lines as tall as the buttons, with the same pill buttons right after it. Fixed, with a fade in the page colour behind it.
- Clicking from the homepage, the big name glides to the top left and shrinks, the buttons move with it. The page content (`main`, transition name `content`) fades out fast and only comes in after 0.7 s, once the name has arrived. This is a cross-page view transition (`@view-transition` in global.css, names `brand` and `nav`). Works in Chrome, Edge and Safari 18.2+. Other browsers just load the page.
- `PhotoGrid`: equal columns (3 on desktop, 2 below 1024 px). A landscape fills one cell, a portrait spans two rows so it stands as tall as two landscapes, a panorama spans two columns. Dense packing fills gaps. Click opens a full-screen viewer.
- /work/ shows the projects as large cover tiles, two per row.
- No links to bas.plus or mentions of design work on this site.
- /workshops/: copy from the old Lovable page (craft-of-photography.lovable.app), without dates or prices. No workshops are planned, so the call to action is "register interest" (Google Form) plus Instagram for questions. Photos come from the old Lovable page, copied once into `public/photos/workshops/` (hero.jpg plus gallery-06 to gallery-13). Not part of the Lightroom sync.
- /about/: Bas's own copy ("Hi, Bas here,"), with email and Instagram (@bastiaanbrouwers) buttons.

## Design

- The bas.plus design system on colour: white type on `--bg`, white at 66% for body copy, `#f4f3ef` for print borders.
- Manrope and DM Mono 300. Same type scale, 8-column grid with column lines, dot labels with a rule, rounded pill buttons with blur for the menu.

## Writing rules

- Short sentences. British spelling. Lowercase labels and headings where bas.plus has them.
- No em dashes, semicolons, emojis or asterisks. No hook openers.
- Never use: Additionally, Consequently, Hence, However, Moreover, Thus, Adept, Commendable, Dynamic, Exemplary, Innovative, Invaluable, Robust, Vibrant, Aligns, Augment, Facilitate, Maximize, Utilize.
