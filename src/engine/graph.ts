import graphJson from "../../content/graph.json";
import type { Graph, GraphMemory, MemoryId } from "./types";

/** The story graph. Source of truth: docs/02-story-map.md; all links live in content/graph.json. */
export const graph = graphJson as Graph;

export const MEMORY_IDS: readonly MemoryId[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

export function isMemoryId(value: unknown): value is MemoryId {
  return typeof value === "number" && (MEMORY_IDS as readonly number[]).includes(value);
}

export function memoryNode(id: MemoryId, g: Graph = graph): GraphMemory {
  return g.memories[String(id)];
}
