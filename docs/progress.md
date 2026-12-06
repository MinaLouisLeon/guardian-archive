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

### Blender: dome scene (`blender/scenes/dome.py`, `blender/files/dome.blend`)
- Step 1 ✅ exterior massing from the Saint Marc photos: the dome sits on the central pavilion of the main building, facing the field.
- Step 2 ✅ exterior details and materials: brick + cream stone, loggias, gables, dome oculi, lantern, lit windows, lamps, soft uplights on the dome.
- Step 3 ✅ museum room blockout (collection `museum_room`). First built 40 m underground, then moved INSIDE the dome (see fix below).
- Step 4 ✅ museum room details: tiled floor with crosses, wainscot, coffered beams, arched night windows, cases with artifacts, glowing `relic` (+ `hotspot_relic`), `secret_crack` (hide until pressed), `secret_door` (hinged, rotate about Z), `secret_passage`, seats 04–06.
- Step 5 ✅ `public/scenes/dome.glb` (25.4k tris, 157 KB, ~61 KB over the wire) replaces the cubes on `/dome`:
  scroll flies seat_01 → 02 → 03 (the front drum window), a black fade hides the cut through the dome wall, then seat_04 → 05; pressing the relic
  (3D hit target or «المس الأثر») shows `secret_crack` and turns to seat_06; «ادخل الغرفة السرية» swings
  `secret_door` open, then `/meet`. Reduced motion snaps between seats. Path logic in `src/components/scene/domePath.ts` (tested).
  Polish found in the browser: smooth-shaded dome, background = fog colour, larger ground, closer seat_01,
  finer floor crosses, wainscot across the secret door (child object, swings with it).
- **Fix (story):** the museum room is INSIDE the dome, as in docs/01–03 (the dome, known as the school church, holds the
  museum room, and the secret room is attached to it). The room is now the round space under the dome: the drum
  is its wall (built open, as `ring_wall` with a doorway gap), the dome's inner shell its ceiling, night light through
  the drum windows and round windows, six cases in a ring, the relic on the right, the secret door in the back of the
  drum (+Y) with a short lit passage behind it (outside it reads as a small roof housing behind the dome, unseen from the
  front). seat_03 now faces the front drum window; the site snaps (never flies) whenever the camera crosses the dome wall.
- **Detail step A (antiquities and relic):** the plain cones/spheres/boxes in the cases are replaced by modelled pieces of the
  kinds found at Shatby (docs/03, memory 1): Hadra hydriai (lathe body, side and back handles, painted bands and laurel
  wreath), Tanagra-type draped figurines, a painted limestone gravestone with pediment, a lagynos jug, oil lamps, a glass
  unguentarium and bronze coins, on dark felt with risers and museum labels. The relic is a thick broken sherd of a painted
  jar whose break glows (`relic` keeps its name; `hotspot_relic` unchanged). New shared helpers: `blender/lib/shapes.py`
  (lathe, tube, sherd, UV panels), `blender/lib/textures.py` (numpy-painted, packed textures that survive glTF),
  `blender/lib/antiquities.py` (reusable for memory 1). Export: 32,912 tris, 248 KB. Shapes follow the general type, not a
  specific museum piece; the gravestone painting is a generic seated-and-standing scene (needs a source if it should match a
  real Shatby stele).
- **Detail step B (the crack), revised after the owner's check:** the first version sat on the door's face and stayed
  in mid-air when the door opened. Now `blender/lib/cracks.py` (`seam_crack`) runs the crack along the door's hidden
  outline (up the free edge, then along the top, fading out) and splits it at the seam: `secret_crack` is the wall's
  half (with floor rubble, plaster dust and a child glow light), `secret_crack_door` is the door's half, parented to
  `secret_door`, so its broken edge swings away with the door. Each half has a jagged, unevenly broken edge, the seam
  line deeper than the edge, branches and spurs into its own surface, lifted chips and bare patches; the glow texture is
  bright at the seam and dark at the broken edge. `DomeScene` shows/hides both halves. Export: 34,223 tris, 267 KB.
  Browser: relic → crack → door → `/meet`, no errors; GLB checked: `secret_crack_door` is a child of `secret_door`.
  The crack's glow (both halves' glowing material and its light) fades with the door's swing in `DomeScene`, gone
  once the door is open: the light came from behind the door. Not yet seen mid-swing (the page moves on to `/meet`).
- Fix: the secret door was 2 cm narrower than its opening on each side, so the lit passage glowed through and gave the
  door away before the crack. It now fills the opening (1 mm hairline seams only).
- Added `materials.emissive()` and `materials.glass()` to `blender/lib/`. Sizes are estimates (no plans); all are constants at the top of the script.
- Process rule (CLAUDE.md): one Blender step at a time, each approved by the owner, each saved as a `.blend` and loaded in the open Blender session.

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
- [ ] The guardian avatar is the `DotAvatar` placeholder until a character exists. In progress:
  - **Mascot concept (owner's choice):** a hooded keeper. Reference: `img-ref/guardian-mascot/Hooded sorrow.jpg` (a 1904
    marble cemetery statue under a heavy veil; the photo's source and licence are not recorded yet — owner to add).
  - **Step 1 ✅ blockout:** `blender/characters/guardian.py` → `blender/files/guardian.blend`. A weathered-marble hooded
    bust: peaked veil leaning forward, a smooth oval face opening, dark hood lining, a cloak in heavy folds; inside, a
    dark void (the guardian no one sees) with two gold glowing eyes and a glowing mouth line. Nodes for Sidekick: `Head`
    (pivot at the neck, parent of hood/void/eyes/mouth), `Eye_L`/`Eye_R` (origin behind the glow so gaze moves it),
    `Mouth`. 48k tris (to trim in step 3). Preview: `blender/files/guardian_step1_preview.png`.
  - **Step 2 ✅ face shape keys:** all 10 Sidekick keys, each on the part that shows it — eyes: `blink_L`/`blink_R`,
    `lid_half`, `smile` (happy squint), `smile_L`/`smile_R`, `surprised` (wide), `brow_up`/`brow_down` (round / slanted);
    mouth (rebuilt as a thin glowing lens on the void's surface): `mouth_open`, `smile`, `smile_L`/`smile_R`,
    `surprised` (an "O"), `brow_down` (corners down); hood: `brow_up`/`brow_down`/`surprised` move its front edge. The
    hood's thickness and smoothing are baked into the mesh (live modifiers and shape keys do not export together).
    Test glTF export: all 10 keys and `Head`/`Eye_L`/`Eye_R` present, 1.16 MB (mostly the 1K marble texture).
    Previews: `blender/files/guardian_step2_expressions.png`, `guardian_step2_talking.png`.
  - **Step 3 ✅ on the site (browser check pending):** `pnpm scenes guardian` now also builds characters
    (`blender/characters/`) and writes `public/sidekick/guardian.glb` (15,690 tris, 277 KB; avatar budget 30k tris /
    1.5 MB) and the fallback `public/sidekick/guardian.webp` (11 KB, rendered headless with Sidekick's camera and lights,
    transparent). Sidekick's avatar canvas has a fixed camera (no auto-fit), so a `guardian_root` node scales the bust by
    1.85 and lowers it 0.18 so the face sits just above centre. Hood smoothing dropped and marble texture 512 px for the
    avatar size. `src/components/guardian/avatar.ts` defines `guardianAvatar` (`Model3D`, Draco from `/draco/`, extra
    moods `sad` and `worried` for the story); `GuardianProvider` passes it to `<Sidekick avatar>`, replacing `DotAvatar`.
    Sidekick's `validateModelContents` on the exported GLB: no problems. Lint, typecheck, 151 tests and `pnpm build` pass.
    Not yet seen in the browser (the Chrome extension was disconnected): check blinking, gaze, mouth on words, moods.
  - **Spooky pass A ✅ (owner: "more complex and spooky", no new references):** colder, darker marble with fine
    branching cracks glowing gold from inside (separate emission map, `textures.textured(emission_image=…)`); a tall
    outer veil (`guardian_veil`) over the hood, peaked and leaning forward, open around the face, its hem torn into
    ragged points (longer at the back); two long torn strips (`guardian_strip_L/R`) draped on the veil down the chest;
    the inner hood is dark cloth so the face sinks into layered shadow; a faint violet smoke swirl in the face's
    darkness; narrow, slanted ember eyes with a soft halo (in the eye mesh, so it blinks and looks around with it); a
    thin straight mouth at rest. Brow keys also move the veil's edge. Export: 29,266 tris, 683 KB (avatar budget 30k /
    1.5 MB); Sidekick validator: no problems. Avatar framing: scale 1.72, drop 0.22. Preview:
    `blender/files/guardian_spooky_preview.png`.
  - **Spooky pass B ✅ the veil moves:** an armature `guardian_rig` under `Head` (18 bones: veil root, peak, the two edges
    of the face opening, 8 around the torn hem, a 3-bone chain in each strip); the veil and strips are skinned with
    procedural weights. One seamless 5 s loop, `guardian_drift` (frames 0–120 at 24 fps, whole sine cycles): the peak
    sways, the opening breathes, the hem flutters, the strips drift, and 7 small gold embers rise and fade around the
    guardian. Every animated object's action is on an NLA track named `guardian_drift` and the exporter merges tracks by
    name (`EXPORT_OPTIONS` in the script; `export_glb(**options)` and `export_all.py` pass them through). The clip only
    animates bones and ember nodes; Sidekick's validator with `loops: ["guardian_drift"]`: no problems. `avatar.ts` now
    plays it (paused under reduced motion by Sidekick). Export: 29,406 tris, 797 KB. Frames:
    `blender/files/guardian_drift_frames.png`. Browser (`/dome`): the fallback image shows first; after the first real
    interaction the 3D guardian loads (a 96×96 canvas), the embers move between frames, no console warnings or errors.
    Open: at 96 px the details (cracks, halo, veil motion) are hard to read — consider a larger avatar.
  - **Version 2 (owner: version 1 "so bad"; follow `img-ref/guardian-mascot/images.jpg` as closely as possible).**
    `blender/characters/guardian.py` rewritten; version 1 (marble keeper, gold cracks, embers) is gone. The new
    reference: a hood of thin, wet, crumpled slate cloth, a dark face with pale half-lidded eyes, a curtain of dark matted
    strands over the mouth and chest, a braided rope. Source and licence of this photo not recorded yet (owner to add).
    - **Step 1 ✅** hood and cloak in one piece (`guardian_hood`): creases in the mesh (3D ridge waves, hanging folds),
      fine creases in a generated normal map (crossing crease lines) and colour map; dark lining (baked Solidify);
      a narrow squarish opening from the brow down the chest, the brim folded forward over the eyes. A dark body
      inside. The face (`guardian_face`): almost black, rough skin (normal map), heavy brow, sunken sockets, nose,
      cheekbones. Pale eyes with a grey iris, half-lidded at rest, slightly glowing so they read at avatar size.
    - **Step 2 ✅** 150 dark, damp strands (`guardian_strands`) rooted under the eyes, drawn into clumps, hanging over
      the chest and widening; a three-strand braided rope (`guardian_rope`) on the viewer's right.
    - **Step 3 ✅** keys: eyes (blink, lid_half, smile squint, surprised, brows slant), hood brim (brow_up/down,
      surprised), strands (mouth_open and surprised part them at the mouth; smile lifts the corners). Rig
      `guardian_rig` under Head (hood top, brim, 8 hem bones, 5 strand chains, rope chain); one 6 s loop
      `guardian_drift` (bones only). Export options: sparse shape keys, no morphed normals (2.9 MB → 1.29 MB).
      Avatar budget raised to 40k tris (this design: 31,914 tris, 1.29 MB). Portrait framing: scale 2.6, drop 0.68.
      `--sidekick-size` 176 px (120 px on phones) in `app/globals.css`. Sidekick validator: no problems. Browser
      (`/dome`): the 3D guardian loads at 176 px after the first interaction, pale eyes read, no console errors.
      Previews: `blender/files/guardian_v2_vs_reference.png`, `guardian_v2_expressions.png`.
    - Known gaps: from three-quarter views a few cheek strands fan out; the cloth reads a little lighter and glossier
      than the photo under Sidekick's bright lighting; the hood is smoother at the brim than the photo's.
- [ ] `/sandbox` and `00_test` are pipeline checks. Keep or remove them once real scenes exist.

### Next
**M1 — engine and structure** (state, `graph.json`, memory template, navigation, `/debug`, Vitest), all with placeholder cubes.

### Guardian version 3 (option A: Blender's own tools) — in progress
- Owner rejected version 2 ("ugly, not realistic"); chose a real sculpt workflow: cloth simulation, hair, baking.
  Rule: after each step the owner checks it in Blender (viewport framed on the model) and approves before the next.
- Script `blender/characters/_guardian_sculpt.py` (underscore: not exported by `pnpm scenes` until step 4), run
  headless: `blender -b --factory-startup --python blender/characters/_guardian_sculpt.py -- step1 [--rebake]`.
  File: `blender/files/guardian_sculpt.blend`. The site still shows version 2 until step 4.
- **Step 1 (awaiting owner review):** a loose hood (30% roomier than the head-and-shoulders form) dropped onto the
  form and simulated (120 frames, self-collision, shrink 8% for crumpling, the brim softly pinned over the brow so
  the long back cannot drag it off). The draped mesh is the web mesh (9,614 faces); crinkles are displaced into a
  subdivided copy and baked to a normal map; fold shadows baked as ambient occlusion into the colour.
  Fixes on the way: crown pinned in the air (hood hung like a bag), hood sliding back, a visor-like brim, streaked
  bakes (two-sided high copy, decimation slivers).
- **Step 1 ✅ approved by the owner.**
- **Step 2 (awaiting owner review): the face.** `guardian_face`: a dense head (96×72) with anatomy pushed out of the oval
  (heavy brow, deep sockets and dark hollows under them, nose bridge, nose, tip and wings, cheekbones, hollow cheeks,
  lips and mouth line, chin, narrower jaw); wrinkles and pores displaced into a subdivided copy and baked to a normal
  map; ambient occlusion (with the hood's brim over it) baked into a rough, mud-streaked very dark grey skin.
  `Eye_L` / `Eye_R`: real eyeballs (sclera, grey iris, dark pupil, wet), origin at the centre so gaze turns them inside
  the sockets; separate half-closed lids (`guardian_lid_upper_*` / `lower_*`) that stay put and will blink in step 4.
  A neck (`guardian_neck`); the form keeps only its body. The face is shaped in Blender (no downloaded base head).
- **Step 2 ✅ approved by the owner.**
- **Step 3 (awaiting owner review): strands and rope.** 340 real hair curves (thick, wet, stuck in clumps, ragged
  tops, ends splitting) rendered with Cycles into a strand atlas with transparency
  (`blender/files/guardian_strands_atlas.png`, darkened to wet black with soft highlights); 35 hair cards in three
  layers (`guardian_strands`, alpha clip → glTF MASK) rooted in the skin under the eyes, falling straight from the chin
  and following the chest, widening; 46 solid wet strands in front (`guardian_strand_tubes`); a three-strand braided
  rope with a fibre texture (`guardian_rope`). Fixed on the way: a "comb" of strands floating off the cheeks (the chest
  depth helper returned the shoulders' radius above the body; the hang rule looked above each strand's root).
- **Step 3 rejected by the owner ("so bad"); version 3 retired.**

### Guardian: the owner's AI-generated model (current)
- Source: `img-ref/guardian-mascot/base_basic_shaded.glb` (owner-generated with an online AI model; 500k triangles,
  one fused mesh, a 2K texture with the lighting painted in and driving emission). A PBR variant
  (`base_basic_pbr.glb`) exists alongside; the owner chose the shaded one.
- `blender/characters/guardian.py` now imports it, decimates it to 40k triangles (UVs and texture kept), frames it
  for Sidekick's fixed avatar camera, and adds Sidekick's required parts as placeholders: `Head` (root pivot),
  `Eye_L`/`Eye_R` empties (the eyes are part of the fused mesh) and the 10 shape keys with no movement. Export:
  39,999 tris, 882 KB (texture 303 KB); fallback `guardian.webp` rendered. Sidekick validator: no problems.
  `avatar.ts`: the old `guardian_drift` loop removed (the clip no longer exists; it would have made Sidekick fall
  back to the image). File: `blender/files/guardian.blend`.
- Browser (`/dome`): the 3D guardian loads at 176 px; no errors from our code (one hydration warning from the
  Grammarly extension's attributes on `<body>`).
- Open: no expressions, gaze or motion yet (placeholders) — next steps as the owner directs. `img-ref/` is not in
  git, so the source file must be kept to rebuild.

### Client demo: the start page and the dome page only (current)
- `src/demo.ts`: `DEMO = true`. `proxy.ts` (Next 16's request proxy) redirects the hidden pages (`/meet`, `/city`,
  `/archive`, `/memory/*`, `/ending`, `/debug`) to `/`; assets and scenes are untouched. The start page always offers
  «ادخل» (no «كمّل» into the hidden archive). The dome ends with a "يتبع…" card after the door opens (instead of
  going to `/meet`), with «ابدأ من الأول». Set `DEMO = false` to open the whole site again.
- **The guardian travels on the dome page.** One fixed spot per camera station (`DOME_SEATS` in DomeScreen: high in
  the sky on the right, beside the dome on the left, at the front window, inside the room on the left, by the relic);
  as the scroll reaches each station the page plays that seat (`goTo`) and the guardian flies there on Sidekick's
  spring. After the crack it flies beside the door text and button. `src/components/guardian/GuardianSpot.tsx`: an
  invisible box the guardian's size plus a `SidekickAnchor`. The current spot is also the `perch` anchor, so after a
  line the guardian stays there instead of returning to the corner. Seats `dome.descent`, `dome.window`,
  `dome.relic` added (silent); all guardian seats stay `flow: false`.
- Tried and dropped: Sidekick's in-page flow seats (scroll-scrubbed) — they scroll away with the page, while the
  dome's 3D picture is fixed and the scroll only drives the camera.
- Browser: start → dome → each station → relic → crack → door → end card; hidden pages redirect; no errors from our
  code. In the automated tab, animation was throttled to ~1 fps (background tab), so the spring looked slow there.
- Not touched (hidden for the demo): meet, city, archive, memories, ending.
- **Slower guardian flights.** Sidekick's engine has a `spring` option (default stiffness 170, ~0.5 s per flight),
  but `SidekickProvider` 1.2.0 does not pass it on. `pnpm patch` adds a `spring` prop to the provider
  (`patches/@mihawk-solutions__sidekick-react@1.2.0.patch`, registered in `pnpm-workspace.yaml`
  `patchedDependencies`, hash in `pnpm-lock.yaml`); pnpm re-applies it on every install, including Vercel's.
  `GuardianProvider` sets `spring={{ stiffness: 14 }}` (~1.5–2 s glide). Verified with a clean install
  (`node_modules` deleted, `pnpm install --frozen-lockfile`): the patch is applied, `pnpm build` passes, and the
  production bundle passes `spring` into `createSidekick` with `stiffness:14`. Commit `patches/`,
  `pnpm-workspace.yaml` and `pnpm-lock.yaml` together. Better long-term: add the prop to Sidekick itself and drop
  the patch.
- The dev-server reload loop seen right after patching was a stale build cache from changing `node_modules` under
  a running server; after the clean install (and a fresh `.next`) `/dome` loads once and stays put.
- **Dome lines written (awaiting owner approval before the voice):** the six dome seats (`intro.dome`,
  `dome.descent`, `dome.window`, `intro.museum`, `dome.relic`, `intro.door`) have final text in the guardian's voice
  (docs/03: Alexandrian colloquial, short, mysterious, spoken to the visitor; facts only from docs/03). The silent
  stations now speak too. Next: voice (M7: ElevenLabs, candidate voices Adam / Mamdoh / Haytham or Voice Design,
  then `sidekick-voice` for MP3s and word timings).
- **Voice generated (dome lines):** owner's custom voice «gaurdian» (`kEDv2ZgSLnaTwiSk5WDm`, Voice Design, Arabic),
  model Eleven v3, stability 0.5, directed text from `content/voice/guardian.voice.ar.ts` (audio tags; a test checks the
  words equal the bubble text). `pnpm voice:generate [ids] [--force]` (`scripts/voice-generate.ts`) writes
  `recordings/ar/<line-id>.wav`; 24 kHz (the plan refuses 44.1 kHz PCM). Six files, 6–9.4 s each. `tsconfig`:
  `allowImportingTsExtensions` for the script. Next (owner to approve): listen; then `sidekick-voice build`
  (needs ffmpeg + whisper.cpp + an Arabic-capable ggml model) and the voice manifest on the provider.
- **Voice on the site:** `sidekick.voice.config.ts` (script `content/registry.ts`, recordings `recordings/ar`, out
  `public/sidekick/voice/ar`, whisper.cpp + multilingual `models/ggml-small.bin`, a machine-local hard link, `/models`
  git-ignored). `pnpm voice:build` → 6 MP3s (~390 KB) + `manifest.json`; whisper mis-hears some colloquial words, so
  their highlight times are interpolated. `pnpm voice:check`: OK. `GuardianProvider` passes
  `voice="/sidekick/voice/ar/manifest.json"` (fetched once «ادخل» turns the voice on). Browser: the manifest and the
  current line's MP3 load and play (state `speaking`); not heard (no audio in the test browser). To check: the bubble
  while the voice plays; once the tab went back to `/` unexpectedly and the guardian kept its dome position there.
- **Start again clears progress:** the demo's end card «ابدأ من الأول» calls the game store's `reset()` (fresh state,
  saved over `guardian-archive:game` in localStorage) before going to `/`. Browser: after the end card, started
  false, no visits, «ادخل» shown.
