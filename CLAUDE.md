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
- **Privacy (Nigeria Data Protection Act 2023):** collect the minimum. Location stays on the phone unless the user opts in, and shared routes are anonymised on the phone first. Accounts are open to anyone 13+ (date of birth at sign-up); under-18 profiles are private by default. Anything that relies on consent is for 18+ only.
- **Independent project:** never use the official ESUT logo; always show "independent student project" where relevant.
- **Accessibility:** WCAG 2.2 AA. Visible focus, labels for screen readers, large tap targets, respect reduced motion.
- **Performance:** must work on low-end Android phones over slow 3G. Keep pages light.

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
- `lib/store.ts` everything remembered on the phone (`createStore`), never sent anywhere
- `lib/offline-map.ts` saves campus tiles (about 540 KB) to the `campus-map` cache; `app/sw.ts` serves map requests from it first
- `components/AppUpdates.tsx` checks for a new version when the student returns; reloads by itself only at the start of a visit, otherwise shows a button
- `components/` other reusable pieces: `AppNav` (bottom menu on phones, top menu on computers), `PageShell` (title, intro, `BuildNote`), `ThemeChooser`, `CampusMap` (MapLibre 6, loaded only on the Map tab)
- Map: base data is OpenStreetMap via OpenFreeMap (free, no key), styled in `lib/map-style.ts`. It is labelled a draft until our verified layer exists. MapLibre 6 needs its worker as a separate file: `scripts/copy-map-worker.mjs` copies it to `public/` before every dev and build (git-ignored). Its CSS overrides classes on the map container, so position that with inline styles
- 3D buildings do not come from OpenFreeMap (its copy lags OSM by weeks). `npm run pull-buildings` (`scripts/pull-osm-buildings.mjs`) reads every building in `ESUT_BOUNDS` straight from the OSM API into `public/data/campus-buildings.geojson` (each with a steady `id` and centre; the same run also writes `campus-paths.json` and `osm-places.json`; height = OSM `height`, else storeys × 3.5 m, else one storey). It refuses to save if the count halves (`--force` overrides). GitHub Actions runs it daily (`.github/workflows/pull-buildings.yml`) and commits changes, which Vercel deploys. Keep its BBOX in step with `ESUT_BOUNDS`. It also merges `data/open-buildings-esut.geojson`: 634 unchecked AI-detected outlines from Microsoft Global ML Building Footprints (ODbL, credited in the map attribution), made by the one-off `scripts/import-open-buildings.mjs` (campus outline + 120 m). They get `source: "ai"`, a guessed 2 storeys (founder's choice, Dec 2026), a dimmer colour, shapes under 30 m² hidden, and are dropped wherever an OSM building overlaps. Never add Google Maps data (its terms forbid copying). Serwist precaches everything in `public/` already: never list a public file again in `additionalPrecacheEntries` (duplicate entries crash the service worker)
- `lib/` shared settings: `brand.ts` (name, colours), `nav.ts` (menu tabs), `theme.ts` (dark/light/system, applied before first paint)
- Placeholder pages must stay honest: say what is coming, never show invented content as real
- `scripts/generate-icons.mjs` draws the app icons (`npm run icons`)

## Commands

- `npm run dev` start the app for development (service worker off) at http://localhost:3000
- `npm run build` then `npm run start` run the real production version (service worker on)
- `npm run typecheck` and `npm run lint` check the code; run both before finishing any change

Note: the browser pane in the Claude app cannot register service workers. Test offline features in Chrome or with Playwright.
