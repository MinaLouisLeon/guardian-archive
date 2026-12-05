# Progress

Updated at the end of every session. Newest session first.

---

## 2026-12-04 — M2: start and archive (code done, Blender scenes waiting for references)

### Done
- **Flow:** `/` (sentence typed letter by letter, «ادخل» also turns the voice on, "التجربة أحسن بالصوت") → `/dome` (scroll descent to the museum room; pressing the glowing relic, or the «المس الأثر» button, opens a crack) → `/meet` (three guardian lines, «كمّل», empty folders on the shelves) → `/city` → memory 1.
- **`/city` (city window):** schematic map; open memories pulse and can be entered, visited ones glow, lost ones go grey. First arrival shows only Shatby. Reachable from the archive too.
- **Archive:** three shelves × 4 folders; folder look per state (locked dusty, open lit, saved gold seal, lost holed and see-through); `Gravestone` counter (SVG, tap to enlarge, `archive.counter` line); four unlabeled `TraceSlots`; «نافذة المدينة» link; depart button unchanged.
- Reduced motion: typing shows at once, fade is off. New guardian placeholder lines in `content/guardian.ar.ts`.
- Checked: lint, typecheck, build, 145 tests; browser run of start → dome → meet → city → memory 1 → archive.

### Not done (needs references first, per the working rule)
- [ ] Blender dome scene (dome from above, museum room, secret door): `DomeScene` is cubes. Needs photos from inside Collège Saint Marc.
- [ ] Blender archive room/shelves/folders and the Shatby gravestone model: the archive is CSS, the stone is SVG.
- [ ] Real night map of Alexandria for the city window: dots use **schematic** positions (`POS` in `CityScreen.tsx`), not real geography.
- [ ] Wave sound on the start screen (M7). `sidekick.setVoice(true)` is called on «ادخل» but there are no recordings yet.
- [ ] Final Arabic typography. Not verified on a real phone yet (layouts are responsive).
- [ ] M2 "done" boxes left unticked until you review the look on desktop and mobile.

---

## 2026-12-04 — M1: engine and structure ✅

### UI added (second half of the session)
- Root `GuardianProvider` (one Sidekick, merged script, live `conditions`, save read in an effect). `app/template.tsx` fades between screens.
- `MemoryPlayer` (`src/memories`): window-scroll stations, R3F placeholder cubes (`PlaceholderScene`), hotspots, shuffled cards, result derived from the store, solo mode.
- Pages: `/` (ادخل → memory 1; «كمّل» / «رحلة جديدة» when in progress), `/archive` (4 folder states, counter, trace slots, depart button with confirm, auto-depart at 12), `/memory/[id]`, `/ending` (ending + «حفظت X من ١٢»), `/debug` and `/debug/memory/[id]` (solo play, presets, reset, state dump).
- Removed `/sandbox` (M0 pipeline check); `SceneViewer` stays for real scenes.
- Verified: lint, typecheck, build and 145 tests pass. Browser playthrough: start → Shatby (trace 1, 3 folders open) → archive → reload keeps state → debug preset 11 visited → memory 5 → auto-depart → ending "الحارس المتردد", 11 of 12.

### Notes for M2+
- Sidekick avatar overlaps the archive header title; fix with the real layout.
- `/debug` is not gated yet (M8).
- The trace hotspot (hidden point) is not modelled: traces come from the card for now (M3 adds the hotspot).
- The secret folder crack is only a label on memory 2; the secret scene is M6.

## (earlier in the session) engine and content

### Done
- **Engine (`src/engine`)**: `types.ts`, `graph.ts`, `rules.ts` (pure: `unlock`, `onResult`, `canDepart`, `depart`, `computeEnding`, `holes`, `plants`, secret flag, `parseState`, seeded `shuffled`), `store.ts` (Zustand persist, `skipHydration`, version + migrate, `hydrateGameStore`, `hydrated` flag), `conditions.ts` (custom Sidekick conditions from live state).
- **`content/graph.json`** transcribed row by row from `02-story-map.md`.
- **Content**: `_template` and 12 placeholder memories (`content/memories/NN-slug/memory.json` + `script.ar.ts`, real card labels, all guardian text marked `[نص مؤقت]`), `content/guardian.ar.ts` (archive/ending lines), `content/registry.ts` (merged script for one root provider, memories by id).
- **Tests**: 145 Vitest tests pass (every link row, endings at boundaries and through real paths, plants, traces/secret, depart, persistence round-trip, content vs graph, unique seat/line ids).

### Decisions
- **Result contract gained `choice`** (CLAUDE.md rule 2 amended): outcome/trace/unlocks per card live in graph.json only.
- Holes at the end = 12 − saved (unvisited count as lost); plants from memories 1, 6, 12 with either outcome; the secret never changes the ending.
- 12 saved requires card 3ب (only way to reach memory 4).
- Card order is shuffled with a seed from the persisted `entries` counter (bump `enter()` from a click handler), not `Math.random`.
- Next 16 `cacheComponents` keeps hidden routes mounted (Activity): derive memory-screen phase from the store, not only `useState`.

### Left for M1
- [ ] Root-layout `SidekickProvider` wrapper (window scroll, `usePathname` as route, `conditions`, `hydrateGameStore` in an effect); station lines via `flow: false` seats and `goTo()`.
- [ ] Memory template UI (`src/memories`): stations with scroll, R3F placeholder cubes per station, hotspots, choice cards (shuffled), result, unlock message, replay mode, solo mode.
- [ ] Pages: `/` (start → memory 1, or resume at `/archive`), `/archive` (12 folders in 4 states, counter, trace slots, depart button), `/memory/[id]` (`generateStaticParams`, async `params`), `/ending` (ending + «حفظت X من ١٢» + «رحلة جديدة»), simple fade transition.
- [ ] `/debug`: state dump, open/play any memory solo, reset, presets (6 visited, 3 traces).
- [ ] lint + typecheck, browser playthrough, tick M1 "done" boxes in `04-implementation-milestones.md`.
- Not committed.

---

## 2026-12-04 — M0: repo and tools ✅

### Done
- **Next.js 16.5** (App Router), React 19.3, strict TypeScript, Tailwind 4 and ESLint, using pnpm.
  - Pages live in `app/` at the repo root (as in `04-implementation-milestones.md`); `@/*` points to `src/*`.
  - The root layout is `lang="ar" dir="rtl"`, with Noto Sans Arabic as a placeholder font (final typography in M2).
- **Dependencies:** three 0.187, @react-three/fiber 9.8, @react-three/drei 10.7, zustand 5.1, vitest 5.1.
- **Sidekick 1.2.0:** `sidekick-react`, `sidekick-avatars` and `sidekick-voice` installed from GitHub Packages.
- **Blender pipeline:**
  - `blender/lib/`: `scale` (empty scene, 1 unit = 1 m), `lighting` (night: moon + warm light; fog and background saved as scene extras), `materials`, `markers` (`add_seat`, `add_hotspot`, `add_trace`), `export` (Y-up, Draco GLB, budget report).
  - `blender/scenes/00_test.py`: test cube scene with `seat_01` and `hotspot_test`.
  - `blender/export_all.py` + `scripts/export-scenes.mjs` → **`pnpm scenes [name...]`** builds headless into `public/scenes/`.
- **`/sandbox` page:** shows `00_test.glb` in R3F from `seat_01`, with Sidekick (DotAvatar placeholder), `dir="rtl"`, an Arabic bubble and Arabic control labels.
  - Checked in Chrome: scene, camera, fog and background, bubble, no overflow, no console errors.
- **Scripts:** `dev`, `build`, `lint`, `typecheck`, `test`, `test:watch`, `scenes`, `postinstall` (copies the Draco decoder).

### Decisions
- **Seat orientation:** the glTF exporter converts empties' local axes too. `add_seat` tracks Blender +Y with +Z up, so in the GLB a seat looks down **-Z with +Y up**. The site copies a seat's world transform straight onto the three.js camera. Checked numerically.
- **Light units:** the exporter uses `export_import_convert_lighting_mode="COMPAT"`. The default (`SPEC`, ×683 lm/W) blows out three.js's lights.
- **Fog and background** don't exist in glTF. They are Blender scene custom properties (`fog_color`, `fog_near`, `fog_far`, `background`), exported as scene extras and read by `SceneViewer`.
- **Draco decoder is self-hosted:** copied from `three` into `public/draco/` on install (git-ignored), not loaded from a CDN.
- **Scenes load client-only** through `next/dynamic` with `ssr: false` (`LazySceneViewer`), each in its own bundle.
- **React Compiler is on** (scaffold default), so values from hooks can't be mutated. Use R3F's declarative `<color attach>`, `<fog attach>` and drei's `PerspectiveCamera`.
- **Registry auth:** pnpm 12 ignores credentials in a repo `.npmrc`. The repo `.npmrc` only maps `@mihawk-solutions` to GitHub Packages; the token lives in the user-level `~/.npmrc`.
- **Blender path:** Blender is not on PATH. `scripts/export-scenes.mjs` uses `BLENDER_PATH`, then the newest `C:\Program Files\Blender Foundation\*\blender.exe`, then `blender` on PATH.
- **Working rule:** before building any Blender scene, model or character, ask the owner for reference images first.

### Open / for later
- [ ] **Replace the GitHub token** with a classic PAT that has only `read:packages`. The current one has broad admin scopes. Update `~/.npmrc` and `.env`, then revoke the old token.
- [ ] **Next.js 16.5 is newer than the assistant's training data.** Read `node_modules/next/dist/docs/` before using Next APIs (`AGENTS.md` says the same; `next dev` re-creates it).
- [ ] The scaffold turned on `cacheComponents`, `partialPrefetching` and `reactCompiler` in `next.config.ts`. They're kept on; revisit if they get in the way.
- [ ] Peer-dependency warnings: the eslint-config-next plugins don't list ESLint 10 yet. They come from the scaffold and don't affect anything.
- [ ] M1: move `SidekickProvider` into the root layout so it lives through navigation.
- [ ] The guardian avatar is the `DotAvatar` placeholder until a character exists (needs references).
- [ ] `/sandbox` and `00_test` are pipeline checks. Keep or remove them once real scenes exist.

### Next
**M1 — engine and structure** (state, `graph.json`, memory template, navigation, `/debug`, Vitest), all with placeholder cubes.
