# CLAUDE.md — Guardian Archive (أرشيف الحارس)

Interactive, branching storytelling website about the memory of Alexandria. A guardian living in a secret room in the dome of Collège Saint Marc (Shatby) guides the visitor through 12 memories; choices decide what is saved and what is lost.

## Working rule: ask before every step

Before starting any step of any task (code, content, Blender, voice, setup), describe the step and wait for the owner's yes. Approval of a plan is not approval of its later steps: after each step, report what was done and ask before the next one.

## Voices

The guardian speaks with the owner's own custom voice on ElevenLabs (the owner's ElevenLabs account, key `ELEVENLABS_API_KEY` in `.env`). Every other character voice will also be a custom voice the owner creates. Never pick or generate a stock/library voice.

## Read first

- `docs/01-original-story.md` — the original story and fixed decisions.
- `docs/02-story-map.md` — the source of truth for state, unlock links, traces, secret and endings. `content/graph.json` must match it.
- `docs/03-memories-detailed.md` — per-memory scenes, guardian lines (Egyptian Arabic), real facts and visual references, plus the visitor experience section.
- `docs/04-implementation-milestones.md` — milestones and done criteria. Work only on the current milestone.
- `docs/progress.md` — what was done in previous sessions. Update it at the end of every session.

## Stack

- Next.js (App Router), TypeScript (strict), Tailwind, pnpm.
- React Three Fiber + drei for scenes; scenes are GLB files in `public/scenes/`, lazy-loaded per memory.
- Zustand for game state, persisted to `localStorage`.
- Sidekick: `@mihawk-solutions/sidekick-react`, `sidekick-avatars`, `sidekick-voice` (GitHub Packages). Use `dir="rtl"`. Sidekick `choices` are not supported in v1: choice cards are app UI; talk to the guardian with `sidekick.emit()` / `goTo()` and expose game state as `custom` conditions.
- Blender: Blender MCP for interactive work; the official version of every scene is a `bpy` script in `blender/scenes/`, exported headless by `blender/export_all.py`.

## Architecture rules

1. Three layers: engine (`src/engine`), memory template (`src/memories`), content (`content/`).
2. A memory never imports from or knows about another memory. It only returns a result: `{ memoryId, choice: "a" | "b" | "c", outcome: "saved" | "lost", trace?: 1 | 2 | 3 | 4 }`. `choice` is required because links 3→4, 10→5, 12→11 depend on card ب; outcome, trace and unlocks per choice live in `graph.json` and the engine checks the result against it.
3. All links, plants, traces and ending rules live in `content/graph.json`, never in component code.
4. Every memory is a copy of `content/memories/_template/` with `memory.json` + `script.ar.ts`.
5. Every memory must be playable alone from `/debug`.
6. All user-facing text is Arabic (Egyptian colloquial for the guardian), RTL, and always shown as text even when audio plays.

## Blender rules

- **One step at a time, with approval:** build Blender work as a sequence of small steps (one model, one station, one export). Before starting each step, describe it and wait for the owner's approval. Never start the next step without a yes.
- **Every implementation ships a `.blend` file:** each finished step saves a `.blend` file the owner can open in Blender to check it. The model, character or scene must be loaded in the open Blender session (through the Blender MCP server) so the owner can see it directly, and the `bpy` script in `blender/scenes/` must rebuild the same result.

- Units: 1 unit = 1 meter. Y-up on export (glTF default).
- Shared lighting, materials and export helpers live in `blender/lib/` — reuse them, do not redefine per scene.
- Art direction: simplified "memory" style — soft shapes, fog, warm light at night, real textures (CC0, e.g. Poly Haven) where useful. Not photoreal.
- Budget per scene (target, adjust in M3): ≤ 150k triangles, ≤ 8 MB GLB (Draco/meshopt compressed), textures ≤ 2K.
- Name camera stations in the scene as empties `seat_01`, `seat_02`, … ; they map to Sidekick seats in `memory.json`.
- Interactive hotspots are empties named `hotspot_<id>`; a trace hotspot is `trace_<1-4>`.
- Use placeholder cubes in code until the real scene exists.

## Quality

- Vitest for the engine (links, outcomes, endings). Playwright for full paths (M8).
- Run lint, typecheck and tests before ending a session.
- Do not commit or push unless asked.
- Do not invent historical facts: use only what is in `docs/03-memories-detailed.md`, or flag it in `docs/progress.md` as needing a source.
