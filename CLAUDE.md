# Anza — project notes for Claude sessions

Single-page static site for the Anza brand and the game Anime Pixel Legends. Read this before changing anything.

## Hard requirements from the brief (do not change)
- Welcome text exactly "Thanks for Trusting Anza"; game title exactly "Anime Pixel Legends"; CTA exactly "Click to Get Script"; copy button "Copy Script" → "Copied!".
- Use the client's real logo and thumbnail; never generated replacements. Preserve proportions.
- No fake nav, stats, reviews, counters, or social links. Socials only from `src/config/site.ts`.
- Script text is rendered with `textContent` only (see `highlightLua`), never executed/fetched/modified.
- Static only, GitHub Pages compatible at `/` and `/REPO/` (`base: './'`). No secrets.
- Do not push or publish without the owner's authorization.

## Commands
- `npm run dev` · `npm run build` · `npm run preview` (port 4173)
- `npm test` (Playwright; needs `npx playwright install`) · `npm run test:subpath`
- In sandboxes without Playwright browsers: `PW_CHROMIUM_PATH=/usr/bin/google-chrome npm test -- --project=chromium`
- Skills: `npx skills install` restores `.claude/skills/` from `skills-lock.json`.

## Design system (decided, keep consistent)
- Palette sampled from the AZ monogram: obsidian #08060C, plum #120A20 / #1B0F30, violet-deep #4A0C86, violet #6816B8, orchid #9D46DF, gold #FFBA08, champagne #FFD36A, ink #F7F2FF, mist #A69AB5. Black/violet dominate; gold only on edges, sweeps, highlights, the CTA rim.
- Type: Instrument Serif italic = the gracious voice ("Thanks for Trusting"); Unbounded variable = the brand voice (Anza, title, UI); JetBrains Mono = code only.
- Geometry: the monogram's strokes lean 24.4° from vertical (`--slant`, `--slant-k = tan`). The CTA parallelogram, the chamfered corners (top-left + bottom-right) on the thumbnail frame and modal, and the single light seam all use it.
- Layout: ≥1100px is a two-column "spread" (welcome 5fr | feature 7fr, subgrid so the welcome centres on the artwork). Below that, a left-aligned stack. "Anza" is sized with `min(scale, 100cqi / 3.25)` so it can never clip.
- Motion: one GSAP entrance timeline (`playEntrance`), slow ambient drift (paused when tab hidden or modal open; off on lite devices), pointer tilt on fine pointers only. Hover/press are CSS. Easing from Emil Kowalski: `cubic-bezier(0.23,1,0.32,1)`; GSAP uses `expo.out` / `power2.inOut`. Reduced motion: no entrance, no tilt/drift, opacity-only modal.
- `.is-entering` (set by the inline head script) hides entrance targets before paint; a 3s timeout removes it if JS fails.

## Layout directions explored
1. Stage: centred stack, giant "Anza", artwork below like a cinema screen. Rejected: artwork and CTA fall below the fold on laptops; generic centred hero.
2. **Spread (chosen):** welcome left, framed artwork right with title + CTA under it. Artwork is shown near its native 768px width (sharpest), and the whole story fits one laptop screen.
3. Title card: full-screen welcome, artwork on screen two. Rejected: makes visitors wait/scroll to reach the action.

## Review log
- Pass 1: ambient light invisible (pools mostly offscreen); "Anza" too flat; welcome centred on the whole right column. → moved light pools, richer gradient, subgrid alignment.
- Pass 2: body background painted over the z-index:-1 ambient layer (fixed by leaving the background on `html` only); "Anza" clipped at 1024px by a max-width; reflection band parked mid-frame because GSAP absorbed the CSS translate (now opacity-gated); `scrollbar-gutter` left an empty strip (replaced with a measured `--sbw` padding during scroll lock).
- Pass 3: "Anza" clipped at 2560px → container-query sizing; brightened the bottom gradient stop for contrast; ultrawide max widths; modal entrance shortened to 0.5s.
- Perf: the modal's `drop-shadow` filter re-rasterized during its scale animation (~31 FPS in a software-rendered sandbox) → replaced with a static box-shadow wrapper (~47 FPS there, no frames > 33ms).

## Measured (sandbox: headless Chrome 158, 2 cores, no GPU)
- Playwright (Chromium): 20/20 passing. Subpath check: pass at `/` and `/anza/`. Firefox/WebKit not run (browser download blocked in sandbox).
- Lighthouse mobile: Perf 99, A11y 100, BP 100, SEO 100; LCP 2.0s, CLS 0, TBT 0. Desktop: 100/100/100/100.

## Open items / ideas
- Run `npm test` in Firefox and WebKit on a machine with Playwright browsers installed.
- A higher-resolution thumbnail (1280–1600px wide) from the client would look sharper on large/HiDPI screens.
- Replace the placeholder Lua script in `src/config/site.ts` with the owner's authorized script.
- Socials: none configured (by design until the owner supplies verified URLs).
- The source logo/wordmark files carry a small sparkle watermark in the corner; the shipped crops exclude it. If the owner has clean master files, re-export from those.
