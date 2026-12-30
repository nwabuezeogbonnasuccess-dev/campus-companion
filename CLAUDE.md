@AGENTS.md

# Campus Companion (working name)

A guide to ESUT's Agbani campus for freshers and all students: a detailed interactive map with live walking navigation (the flagship), a freshers' handbook (the second pillar), and four supporting features. Installable web app (PWA). Launch target: mid-October 2027.

The approved product and technical plan lives here: https://claude.ai/artifact/EdniCvEUtfrmnNSZtDLJJR. Follow it. Ask the founder before changing anything it decided.

## Working with the founder

- The founder is a beginner. After each change, explain in plain language what was built and why. Define technical terms the first time they appear.
- The founder wants to understand the code, not just approve it. Prefer clear, simple code with short comments that say *why*.
- Never silently replace the founder's three-phase roadmap or cut a feature; propose, then ask.

## Non-negotiable rules

- **Never invent map data.** No path, shortcut, entrance, building position or direction may appear in the real app unless it is verified and approved. Illustrations must be labelled as sketches.
- **Draft routes (founder's decision, Dec 2026):** directions run on unverified OpenStreetMap paths, always labelled "Draft route". Keep that label, and the dotted line for unmapped hops, until a route is checked on foot.
- **The fun layer never changes the facts.** Animations, Enyioma, Quests and badges sit on top of verified data. They never alter routes or instructions, never delay directions, and switch off on low-end phones and with reduced motion.
- **Privacy (Nigeria Data Protection Act 2023):** collect the minimum. Location stays on the phone unless the user opts in, and shared routes are anonymised on the phone first. Accounts are open to anyone 13+ (date of birth at sign-up); under-18 profiles are private by default. Anything that relies on consent is for 18+ only, except Meet a friend's live "I'm coming" (founder, 30 Dec 2026: no age question; the walker's own tap is the opt-in, no names are stored on the server, and the dot is deleted 5 minutes after the meet-up ends or after one hour).
- **Independent project:** never use the official ESUT logo; always show "independent student project" where relevant.
- **Accessibility:** WCAG 2.2 AA. Visible focus, labels for screen readers, large tap targets, respect reduced motion.
- **Performance:** beauty comes first on the map (founder, Dec 2026), but keep downloads small and the rest of the app light for low-end Android phones on slow 3G.

## Design

- Dark theme by default; light via `data-theme="light"` on `<html>`. The map has its own colours for both in `lib/map-style.ts`.
- Palette "Midnight and sunrise": all colours are tokens in `app/globals.css`. Never hard-code new colours; never use green, purple or pink.
- Fonts: Bricolage Grotesque (headlines, `font-display`), Atkinson Hyperlegible Next (body, `font-sans`).
- Brand name, tagline and core colours live in `lib/brand.ts`. The name is not final: always read it from there.
- Guide character: Enyioma, a friendly young elephant.
- Writing voice: a friendly senior student. Sentence case, plain words, no all-caps labels.

## Tech stack

Next.js 16 (App Router, Cache Components, Turbopack), React 19, TypeScript, Tailwind CSS 4, Serwist (`@serwist/turbopack`) for the service worker.
MapLibre GL JS draws the map.
Planned: Supabase (Postgres + PostGIS, Auth), Cloudflare R2, Vercel.

This Next.js version is newer than most training data: read `node_modules/next/dist/docs/` before using an API you are unsure of.

## Project layout

- `app/` pages and app-wide files (`layout.tsx`, `globals.css`, `manifest.ts`, `sw.ts` service worker, `~offline` page)
- Tabs: `/` Map (the app opens here), `/freshers`, `/services`, `/help`, `/more`; under More: `/my-places`, `/starter-pack` (with `/gpa`, `/timetable`), `/updates`, `/settings`, `/about`
- `app/serwist/[path]/route.ts` builds the service worker once at build time (inside a `"use cache"` helper, required by Cache Components) and serves it at `/serwist/sw.js`
- `content/` what the team writes, kept apart from code: `places.ts` (our verified places), `guides.ts` (Freshers' and starter-pack guides; no `sections` = shown as "being written" with its questions), `answers.ts` (Help desk), `updates.ts` (notices with sources, app changes). New information goes here; no code change needed
- `lib/places.ts` merges three sources: the student's own places (phone only), `content/places.ts`, and `public/data/osm-places.json`. `lib/search.ts` typo-tolerant offline search
- `lib/routing.ts` offline walking directions (Dijkstra over `public/data/campus-paths.json`), turn steps, progress along a route. `lib/location.ts` one shared GPS watcher. `components/map/Walk.tsx` live guidance: voice, rerouting after three fixes off the line, screen wake lock, preview walk
- `lib/steady.ts` steadies the GPS dot and locks it while standing still; `lib/motion.ts` reads the movement sensor to tell standing from walking. Never show raw GPS readings.
- `components/map/` the map's panels; `components/CampusMap.tsx` owns the map and which panel is open. Other pages open the map with `/#place=id`, `/#find=words` or `/#at=lng,lat,name`
- Report a mistake (24 Dec 2026): `components/map/ReportForm.tsx` (from a place's panel, or "Report a mistake here" on the crosshair), sent to `app/api/report/route.ts`, kept by `lib/reports.ts` in the Upstash store (last 500; photos shrunk on the phone to a small JPEG, which also drops the photo's hidden location). The founder sees them at the top of `/admin` and gets a phone alert for each
- `lib/store.ts` everything remembered on the phone (`createStore`), never sent anywhere
- `lib/offline-map.ts` saves campus tiles (about 540 KB) to the `campus-map` cache; `app/sw.ts` serves map requests from it first
- `components/AppUpdates.tsx` checks for a new version when the student returns; reloads by itself only at the start of a visit, otherwise shows a button
- `components/` other reusable pieces: `AppNav` (bottom menu on phones, top menu on computers), `PageShell` (title, intro, `BuildNote`), `ThemeChooser`, `CampusMap` (MapLibre 6, loaded only on the Map tab)
- Map: base data is OpenStreetMap in the OpenMapTiles layout, from OpenFreeMap, but self-hosted since 22 Dec 2026: `python scripts/pull-basemap.py` copies the campus tiles (zoom 10 to 14, `ESUT_BOUNDS` + 1 tile) and the label letters into `public/basemap/`, so the app never calls OpenFreeMap. Rerun it for newer roads; keep its box in step with `ESUT_BOUNDS`. `lib/offline-map.ts` saves the same files for offline use, so `public/basemap/` is kept out of the precache (`globIgnores`). Styled in `lib/map-style.ts`. It is labelled a draft until our verified layer exists. MapLibre 6 needs its worker as a separate file: `scripts/copy-map-worker.mjs` copies it to `public/` before every dev and build (git-ignored). Its CSS overrides classes on the map container, so position that with inline styles
- 3D buildings do not come from OpenFreeMap (its copy lags OSM by weeks). `npm run pull-buildings` (`scripts/pull-osm-buildings.mjs`) reads every building in `ESUT_BOUNDS` straight from the OSM API into `public/data/campus-buildings.geojson` (each with a steady `id` and centre; the same run also writes `campus-paths.json` and `osm-places.json`; height = OSM `height`, else storeys × 3.5 m, else one storey). It refuses to save if the count halves (`--force` overrides). GitHub Actions runs it daily (`.github/workflows/pull-buildings.yml`) and commits changes, which Vercel deploys. Keep its BBOX in step with `ESUT_BOUNDS`. It also merges `data/open-buildings-esut.geojson`: 634 unchecked AI-detected outlines from Microsoft Global ML Building Footprints (ODbL, credited in the map attribution), made by the one-off `scripts/import-open-buildings.mjs` (campus outline + 120 m). They get `source: "ai"`, a guessed 2 storeys (founder's choice, Dec 2026), a dimmer colour, shapes under 30 m² hidden, and are dropped wherever an OSM building overlaps. Never add Google Maps data (its terms forbid copying). Serwist precaches everything in `public/` except `ground/` and `basemap/`: never list a public file again in `additionalPrecacheEntries` (duplicate entries crash the service worker)
- Real 3D buildings: `content/models.ts` lists each finished model (`public/models/*.glb`, 50-300 KB each), its position and turn, plus named shortcuts. `lib/models.ts` draws them with Three.js in a MapLibre custom layer (loaded after the map); the plain block is hidden only once its model is showing, and an unseen `model-taps` block keeps tapping working. Buildings keep their real colours. Six faculties were built from one design: they share `faculty.glb`, whose walls and roofs are grey-white pictures painted at run time from each entry's `coat` (colours and sign). One shadow map follows the view (`aimSun`), coarser when zoomed out. 18 buildings total 2.8 MB (about 1.6 MB compressed) and Serwist saves them all at install: load only when seen if this passes about 5 MB. `areas` holds soft labels such as "Lodges", from the founder, not checked building by building
- Roads and paths on the map are drawn from `campus-paths.json`, the same file as directions. The ground is ESUT's red earth in both themes; navy and orange are for menus
- Online first, offline as a backup (founder's decision, 21 Dec 2026): don't reduce the map's looks to keep it offline or for the cheapest phones
- `lib/` shared settings: `brand.ts` (name, colours), `nav.ts` (menu tabs), `theme.ts` (dark/light/system, applied before first paint)
- Placeholder pages must stay honest: say what is coming, never show invented content as real
- `scripts/generate-icons.mjs` draws the app icons (`npm run icons`)

## Commands

- `npm run dev` start the app for development (service worker off) at http://localhost:3000
- `npm run build` then `npm run start` run the real production version (service worker on)
- `npm run typecheck` and `npm run lint` check the code; run both before finishing any change

Note: the browser pane in the Claude app cannot register service workers. Test offline features in Chrome or with Playwright.

## Nature and the walking view (added 22 Dec 2026)
- The ground (`public/ground/{z}/{x}/{y}.webp`, zooms 14–18, about 8 MB) is painted by `scripts/nature/ground.py` + `mk_tiles.py`: WHERE dry grass, green patches, burnt patches and bare red earth lie comes from the Copernicus Sentinel-2 L2A scene of 19 Dec 2026 (S2B_32NLN / 32NLM, bands B02 B03 B04 B08, resampled to 2 m as `fields.npz`, not committed); the COLOURS were measured from the founder's 21 Dec videos. Credit "modified Copernicus Sentinel data 2026" stays in the map attribution. These pictures are left out of the install download (`globIgnores` in `app/serwist/[path]/route.ts`) and saved on first sight instead (`app/sw.ts`): don't add them back to precache.
- Trees and tall grass (`public/data/campus-trees.json`, made by `scripts/nature/video_trees.py`): ONLY what the founder's videos show, each tree listed with its video and time, placed by eye against OSM paths and building outlines on a plain plan (the old satellite-greenness guesses were removed on 22 Dec 2026 at the founder's request: some trees did not exist). Never take tree positions from Esri or any satellite picture: Esri is for viewing only. Exact positions are to come from trees mapped on OpenStreetMap, which needs the founder's OSM account and their yes before each upload. Kinds and colours (mango, broad, umbrella, feathery, eucalyptus, palm, pawpaw, banana, hedge, tall dry grass) come from the videos. Drawn by `lib/nature.ts` as instanced meshes, on the map from zoom 14.8.
- Seasons (founder, 22 Dec 2026): from April to October the map uses `public/ground-wet/` (the same places painted in rainy-season greens, `GROUND_SEASON=wet python scripts/nature/mk_tiles.py`, colours from a rainy-season aerial photo), otherwise `public/ground/`. `lib/daylight.ts` picks the season and also gives the real sun over Agbani: the map's light (`followSun` in `lib/map-style.ts`), the buildings' sun and shadows (`lib/models.ts`) and the walking view's sky (`lib/walk-scene.ts`) follow the clock, checked every five minutes. Night dims the ground but never so far that labels are hard to read. `ground.py` reads `fields.npz` from `GROUND_FIELDS` (not committed).
- Burnt ground is painted as grass (founder's choice). When the ground is repainted, bump `?v=` on the ground tile URLs in `lib/map-style.ts` and `lib/walk-scene.ts`, or phones keep their saved old pictures.
- The walking view (`components/WalkView.tsx`, engine `lib/walk-scene.ts`, opened by the footprints button) has two modes: Explore (stick, drag to look, arrows/WASD; no GPS; starts where the map was looking) and First person (follows GPS and compass, glides instead of jumping). Same GLBs, ground, paths and trees as the map; walls stop the walker.

## Private preview (from 22 Dec 2026)

The whole app is behind an access code until launch. `proxy.ts` sends anyone without the `cc_access` cookie to `/unlock`. `lib/access.ts` reads one SHA-256 fingerprint per person from the `ACCESS_HASHES` environment variable (Vercel settings, and `.env.local` locally), never from the repo. The codes are in `../access-codes.txt`, outside the repo, and must never be committed or written in chat. To add or remove someone, change `ACCESS_HASHES` on Vercel and redeploy. To launch publicly, delete `proxy.ts`.
