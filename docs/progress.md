# Progress

Updated at the end of every session. Newest session first.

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
