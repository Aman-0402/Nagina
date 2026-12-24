# Agent.md: Nagina

Sample jewellery website, one of the portfolio demos. React 19, TypeScript, Vite 8, three.js (no framework), lucide-react, plain CSS in `src/index.css`. No Tailwind. Plum velvet, rani pink and gold; Marcellus and Mukta.

## Rules

- **Commit and push to `origin/main` after every change**, without waiting to be asked.
- **No co-author.** No `Co-Authored-By` line or any other co-author or tool attribution in commits.
- Add an entry to "Progress" below with every change, and keep "Still to do" current.
- Keep `noindex`. No real business's name, prices or photos, no invented reviews or ratings. No online payment.
- Rates are samples and must stay labelled as samples. Do not claim a hallmark registration or certificate the sample shop does not have.
- This repository is public: no lead data, no secrets.
- Respect `prefers-reduced-motion`. Keep the page free of sideways scroll from 320px to 2560px.
- Content width is 1450px (`.wrap` in `src/index.css`), chosen by the owner. Phones matter most: check every change at 390px.

## Commands

`npm run dev` (:5194), `npm test`, `npm run check`, `npm run build`. A push to `main` deploys through `.github/workflows/pages.yml`.

## Map

| File | What |
|---|---|
| `src/site.ts` | All content: place, rates, gold, stones, shapes, settings, carats, ready pieces |
| `src/logic.js` | Price split, exchange value, ring sizes, address parsing, shop hours (tests in `test/`) |
| `src/jewel/gem.ts`, `outline.ts` | Cut stones: a convex solid whose shader follows light inside it (refraction, total internal reflection, colour split) |
| `src/jewel/studio.ts` | Lighting made from code: soft panels for gold, small bright lamps for stones |
| `src/jewel/build.ts` | Every ring setting and ready piece, from code |
| `src/jewel/scene.ts` | Renderer, turning, glints. Touches no page objects, so it can run in a worker (`scene.worker.ts`) |
| `src/jewel/view.ts` | The page's half: canvas, size, drag. Starts the worker, or draws on the page where a worker cannot |
| `src/jewel/stills.ts` | Dev only: draws the pictures in `public/pieces/` |
| `src/jewel/film.ts` | Dev only: the opening film (rough stone, four cuts, set into its ring), saved frame by frame into `public/intro.mp4` |
| `src/JewelStage.tsx` | Picture or live 3D |
| `src/Header.tsx` | Top bar; below 900px the pages sit in a panel behind one button |
| `src/Home.tsx`, `Designer.tsx`, `Collection.tsx`, `Size.tsx`, `Pages.tsx` | Home; ring designer; collection, 3D window and tray; size finder; about and visit |
| `src/Intro.tsx` | Plays the film on the home page, once per visit; a drawn stone if it cannot play; `?intro` replays it |

Each page is its own HTML file (`data-page` picks what to show). Phones see pictures and load three.js only after a change, "Turn it in 3D" or opening a piece. After changing how a piece looks, draw its picture again: in the dev server call `mountStill(id, 900)` from `src/jewel/stills.ts`, screenshot with a transparent background and save as 800px WebP.

To remake the film: in the dev server call `const f = await mountFilm(720, 2)` from `src/jewel/film.ts`, save `f.frame(i / 30)` for each frame up to `LENGTH`, then encode with ffmpeg as H.264 (`-crf 26 -x264-params aq-mode=3:aq-strength=1.2 -pix_fmt yuv420p -movflags +faststart -an`, BT.709). Its last frame should match the ring on the home page.

## Progress

- 2026-12-23: upgrade. The 3D ring now has a control bar (Home and Designer, shown once 3D is ready): light moods Shop, Day and Diya (`studio(renderer, mood)` rebuilds the lighting; `kit.setEnv` swaps what stones reflect; exposure per mood in `EXPOSURE`), turn left and right, turn by itself (hidden with reduced motion), closer, further and reset (scene messages `mood`, `nudge`, `auto`, `zoom`, `reset`). A finder on Home (`Finder.tsx`: occasion, look and budget give up to three pieces, built from `pickJewellery`, `biggestCarat` and the tables in `site.ts`; rings use the first `LOOK_RINGS` recipe that fits the money). A facts band (design count from `countDesigns`), two made-up team badges on About, address and Call and WhatsApp buttons in the footer, base type 18px. The finder's ring pictures are the setting stills, so they say to open the designer for the exact metal and stone.
- 2026-12-22: `recover.ts` (a build plugin) adds `recover.js` to every page: if a script or stylesheet of the site 404s after a deploy (old cached HTML), the page reloads once by itself instead of staying blank.
- 2026-12-21: new opening: a film of a rough stone cut and set into its ring (replaces the line drawing; home page only).
- 2026-12-22: 3D moved to a worker. Starting it had frozen the page for up to half a second.
- 2026-12-21: first version: home, ring designer, collection, ring size, about, visit; ray-traced stones; price split.

## Still to do

- A real shop's name, phone, address, BIS registration, daily gold rate, stone prices and its own photos before use.

## Copyright header

Every source file starts with the copyright notice from LICENSE (`/*! ... */` in ts, tsx, js, mjs and css; an HTML comment in html). Put the same notice at the top of every new file and never remove it. Keep `LICENSE`, the README section and the package.json author and license fields.
