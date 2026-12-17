# Anza

The single-page site for **Anza** and **Anime Pixel Legends**: a cinematic welcome, the game's key art, and a script panel with one-click copy.

Static and dependency-light: Vite + vanilla TypeScript + CSS + GSAP. No server, database or secrets. Builds to plain files in `dist/` that run on GitHub Pages at either `https://USERNAME.github.io/` or `https://USERNAME.github.io/REPOSITORY/`.

![Desktop](docs/screenshots/desktop-home.png)

---

## 1. Install dependencies

Requires Node.js 20.19+ or 22.12+ (the current LTS is fine).

```bash
npm install
```

## 2. Start the development server

```bash
npm run dev
```

Open the address it prints (usually http://localhost:5173/).

## 3. Build the production website

```bash
npm run build
```

This type-checks the code and writes the finished site to `dist/`.

## 4. Test the production build

```bash
npm run preview            # serves dist/ at http://localhost:4173/

# Browser tests (first time only: download the test browsers)
npx playwright install
npm test                   # Chromium, Firefox and WebKit

# Checks the build at both GitHub Pages address styles (/ and /REPOSITORY/)
npm run test:subpath

# Optional Lighthouse audit (with `npm run preview` running in another terminal)
npx lighthouse http://localhost:4173/ --view
```

If Playwright can't download its browsers, point it at an installed Chrome:
`PW_CHROMIUM_PATH="/path/to/chrome" npm test -- --project=chromium`

## 5. Upload the repository to GitHub

1. Create an empty repository on GitHub (for example `anza`). Don't add a README or licence there.
2. In this folder:

```bash
git init
git add .
git commit -m "Anza website"
git branch -M main
git remote add origin https://github.com/USERNAME/REPOSITORY.git
git push -u origin main
```

To use the address `https://USERNAME.github.io/` with no repository path, name the repository exactly `USERNAME.github.io`.

## 6. Enable GitHub Pages with GitHub Actions

1. On GitHub, open the repository → **Settings** → **Pages**.
2. Under **Build and deployment**, set **Source** to **GitHub Actions**.
3. Push to `main` (or open **Actions** → **Deploy to GitHub Pages** → **Run workflow**).

The workflow in `.github/workflows/deploy.yml` installs, builds and publishes `dist/`. When it finishes, the site's address appears on the workflow run and in **Settings → Pages**.

No `base` setting needs changing: `vite.config.ts` uses relative asset paths (`base: './'`), so the same build works at the root and under a repository path. The workflow also passes the site address to the build so link previews (Discord, X, etc.) get an absolute image URL.

## 7. Replace the logo

The site uses `src/assets/anza-logo.webp` (410×288, transparent background) and a small copy, `src/assets/anza-logo-160.webp` (160×112), for the footer and small screens.

1. Export your logo as a WebP or PNG with a transparent background, cropped tight to the mark.
2. Replace both files, keeping the names. If the new logo's proportions differ, update the `width`/`height` attributes on the two logo `<img>` tags in `index.html` and the `aspect-ratio` values for `.brand__logo` and `.site-footer__logo` in `src/styles/layout.css`.
3. Replace the browser icons in `public/`: `favicon-32.png` (32×32), `favicon-64.png` (64×64), `favicon.webp` (64×64) and `apple-touch-icon.png` (180×180, on a solid background).
4. Optional: replace `public/og-image.jpg` (1200×630), the image shown in link previews.

## 8. Replace the game thumbnail

1. Replace `src/assets/game-thumbnail.webp` (the main image) and `src/assets/game-thumbnail-480.webp` (a 480px-wide copy for phones), keeping the names.
2. Use 16:9 images. A larger main file (1280–1600px wide) will look sharper on big and high-density screens; the current artwork is 768×432.
3. If the size changes, update the `width`/`height` attributes on the thumbnail `<img>` in `index.html` and the `768w` value in its `srcset`.
4. Update the image's `alt` text in `index.html` to describe the new artwork.

## 9. Update the Lua script

Open **`src/config/site.ts`** and replace the text between the backticks of `luaScript`:

```ts
luaScript: `-- your script here
print("hello")`,
```

- The popup shows this text exactly and the Copy Script button copies it exactly. It is always treated as plain text: never run, fetched, changed or inserted as HTML.
- If your script contains a backtick `` ` `` or `${`, write them as `` \` `` and `\${`.
- Everything in this file is public once deployed. Never put passwords, API keys or tokens in it.

Then rebuild (`npm run build`) or push to `main` to redeploy.

## 10. Add official social links

In `src/config/site.ts`, add entries to `socials`. Only `https://` links are shown; the list is hidden while empty.

```ts
socials: [
  { label: 'YouTube', url: 'https://www.youtube.com/@your-channel' },
  { label: 'Discord', url: 'https://discord.gg/your-invite' },
],
```

---

## Project structure

```
.github/workflows/deploy.yml   GitHub Pages deployment
public/                        favicons, social preview image, robots.txt (copied as-is)
src/config/site.ts             ← the file you edit: script, game title, social links
src/assets/                    logo, thumbnail, self-hosted fonts (+ their OFL licences)
src/styles/tokens.css          palette, type scale, geometry, easing
src/styles/layout.css          page layout and components
src/styles/animations.css      modal, copy states, reduced-motion rules
src/animations/motion.ts       GSAP entrance timeline, ambient light, pointer tilt
src/components/script-modal.ts popup, focus handling, Lua highlighting, clipboard
tests/                         Playwright tests and the subpath hosting check
docs/screenshots/              reference screenshots
.claude/skills/                design skills (not committed; restore with `npx skills install`)
skills-lock.json               which skill versions were used
```

## Fonts

Unbounded, Instrument Serif and JetBrains Mono are self-hosted under the SIL Open Font License 1.1; the licence texts are in `src/assets/fonts/`.
