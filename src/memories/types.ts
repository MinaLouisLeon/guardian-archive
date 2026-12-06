import type { ChoiceId, MemoryId, MemoryKind } from "@/engine/types";

/** The shape of content/memories/<NN-slug>/memory.json. Outcomes and links live in graph.json, not here. */
export type MemoryDef = {
  id: MemoryId;
  slug: string;
  title: string;
  kind: MemoryKind;
  /** GLB in public/scenes/. `null` until the real scene exists: the template draws placeholder cubes. */
  scene: string | null;
  /** Camera stations, in scroll order. `seat` is the Blender empty (seat_01…); `line` is the Sidekick seat id. */
  stations: { seat: string; line: string; caption: string }[];
  /** Points of interest in the scene. Hotspot names follow hotspot_<id> in Blender. */
  hotspots: { id: string; station: number; text: string }[];
  /** The three cards. Shown in a different order on each visit; identified by letter, never by position. */
  choices: { id: ChoiceId; label: string }[];
};
