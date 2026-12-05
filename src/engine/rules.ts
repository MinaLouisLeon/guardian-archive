import { graph as defaultGraph, MEMORY_IDS, memoryNode } from "./graph";
import type {
  ChoiceId,
  Ending,
  GameState,
  Graph,
  MemoryId,
  MemoryResult,
  MemoryStatus,
  TraceId,
} from "./types";

/** Pure rules. No store, no storage, no React: state in, new state out. */

export function createInitialState(g: Graph = defaultGraph): GameState {
  const statuses = {} as Record<MemoryId, MemoryStatus>;
  for (const id of MEMORY_IDS) statuses[id] = g.initialOpen.includes(id) ? "open" : "locked";
  return {
    statuses,
    visitOrder: [],
    choices: {},
    traces: [],
    started: false,
    departed: false,
    secretSeen: false,
    entries: 0,
  };
}

/** Promotes locked → open. Never touches an open, saved or lost memory. */
export function unlock(state: GameState, id: MemoryId): GameState {
  if (state.statuses[id] !== "locked") return state;
  return { ...state, statuses: { ...state.statuses, [id]: "open" } };
}

/**
 * Applies a memory's result. A result is final: a second result for the same memory changes
 * nothing (a saved memory replays with no effect, a lost one only repeats its line).
 * Throws when the result is impossible: unknown choice, a locked memory, or an outcome/trace
 * that disagrees with graph.json.
 */
export function onResult(state: GameState, result: MemoryResult, g: Graph = defaultGraph): GameState {
  const status = state.statuses[result.memoryId];
  if (status === "saved" || status === "lost") return state;
  if (status === "locked") throw new Error(`Memory ${result.memoryId} is locked`);

  const node = memoryNode(result.memoryId, g);
  const choice = node.choices[result.choice];
  if (!choice) throw new Error(`Memory ${result.memoryId} has no choice "${result.choice}"`);
  if (choice.outcome !== result.outcome || choice.trace !== result.trace) {
    throw new Error(`Result ${JSON.stringify(result)} disagrees with graph.json`);
  }

  let next: GameState = {
    ...state,
    statuses: { ...state.statuses, [result.memoryId]: choice.outcome },
    visitOrder: [...state.visitOrder, result.memoryId],
    choices: { ...state.choices, [result.memoryId]: result.choice },
    traces:
      choice.trace !== undefined && !state.traces.includes(choice.trace)
        ? [...state.traces, choice.trace]
        : state.traces,
  };
  for (const id of [...node.alwaysUnlocks, ...(choice.unlocks ?? [])]) next = unlock(next, id);
  return next;
}

export function savedCount(state: GameState): number {
  return MEMORY_IDS.filter((id) => state.statuses[id] === "saved").length;
}

export function lostCount(state: GameState): number {
  return MEMORY_IDS.filter((id) => state.statuses[id] === "lost").length;
}

/** Memories finished with a result. */
export function visitedCount(state: GameState): number {
  return state.visitOrder.length;
}

/** Holes so far: only memories already lost. */
export function holes(state: GameState): number {
  return lostCount(state);
}

/** Holes at the end: lost plus never visited (`total - saved`). */
export function finalHoles(state: GameState, g: Graph = defaultGraph): number {
  return g.totalMemories - savedCount(state);
}

/** Plants come from the sea memories, whatever the outcome. Nature is not up to the visitor. */
export function plants(state: GameState, g: Graph = defaultGraph): number {
  const grown = MEMORY_IDS.filter(
    (id) => memoryNode(id, g).plant && (state.statuses[id] === "saved" || state.statuses[id] === "lost"),
  ).length;
  return Math.min(grown, g.maxPlants);
}

export function isComplete(state: GameState, g: Graph = defaultGraph): boolean {
  return visitedCount(state) >= g.totalMemories;
}

/** The "guardian prepares to leave" button shows after 6 finished memories. */
export function canDepart(state: GameState, g: Graph = defaultGraph): boolean {
  return !state.departed && visitedCount(state) >= g.departAfter;
}

/** The guardian leaves on his own once all 12 are finished. */
export function shouldAutoDepart(state: GameState, g: Graph = defaultGraph): boolean {
  return !state.departed && isComplete(state, g);
}

export function depart(state: GameState, g: Graph = defaultGraph): GameState {
  if (state.departed) return state;
  if (!canDepart(state, g)) throw new Error("The guardian cannot leave yet");
  return { ...state, departed: true };
}

/** The ending depends only on how many of the 12 are saved; unvisited memories count as lost. */
export function computeEnding(state: GameState, g: Graph = defaultGraph): Ending {
  const saved = savedCount(state);
  const band = g.endings.find((e) => saved >= e.minSaved && saved <= e.maxSaved);
  if (!band) throw new Error(`No ending covers ${saved} saved memories`);
  return {
    id: band.id,
    saved,
    holes: finalHoles(state, g),
    plants: plants(state, g),
    secret: state.secretSeen,
  };
}

/** All four traces collected: a crack shows on the theatre folder. */
export function isSecretRevealed(state: GameState, g: Graph = defaultGraph): boolean {
  return g.secret.requiredTraces.every((t: TraceId) => state.traces.includes(t));
}

/** The secret does not count toward the 12 and never changes the ending. */
export function completeSecret(state: GameState, g: Graph = defaultGraph): GameState {
  if (!isSecretRevealed(state, g)) throw new Error("The secret is not revealed yet");
  return state.secretSeen ? state : { ...state, secretSeen: true };
}

export function markStarted(state: GameState): GameState {
  return state.started ? state : { ...state, started: true };
}

/** Called from a click handler when a memory is entered. */
export function enterMemory(state: GameState): GameState {
  return { ...state, entries: state.entries + 1 };
}

/** The result a given card would produce, looked up in graph.json. */
export function resultFor(memoryId: MemoryId, choice: ChoiceId, g: Graph = defaultGraph): MemoryResult {
  const c = memoryNode(memoryId, g).choices[choice];
  if (!c) throw new Error(`Memory ${memoryId} has no choice "${choice}"`);
  return c.trace === undefined
    ? { memoryId, choice, outcome: c.outcome }
    : { memoryId, choice, outcome: c.outcome, trace: c.trace };
}

/** Deterministic Fisher–Yates shuffle (mulberry32), so render stays pure. */
export function shuffled<T>(items: readonly T[], seed: number): T[] {
  let s = seed >>> 0;
  const rand = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Validates data read from storage. Returns a safe state, or null when the shape is wrong
 * (a corrupt or outdated save), so the caller can start fresh instead of crashing.
 */
export function parseState(raw: unknown, g: Graph = defaultGraph): GameState | null {
  if (typeof raw !== "object" || raw === null) return null;
  const r = raw as Record<string, unknown>;
  const statuses = r.statuses as Record<string, unknown> | undefined;
  if (!statuses || typeof statuses !== "object") return null;
  const valid = new Set(["locked", "open", "saved", "lost"]);
  for (const id of MEMORY_IDS) if (!valid.has(statuses[String(id)] as string)) return null;
  if (!Array.isArray(r.visitOrder) || !r.visitOrder.every((v) => MEMORY_IDS.includes(v as MemoryId))) return null;
  if (!Array.isArray(r.traces) || !r.traces.every((t) => [1, 2, 3, 4].includes(t as number))) return null;
  const base = createInitialState(g);
  return {
    ...base,
    statuses: Object.fromEntries(MEMORY_IDS.map((id) => [id, statuses[String(id)]])) as GameState["statuses"],
    visitOrder: r.visitOrder as MemoryId[],
    choices: typeof r.choices === "object" && r.choices !== null ? (r.choices as GameState["choices"]) : {},
    traces: r.traces as TraceId[],
    started: r.started === true,
    departed: r.departed === true,
    secretSeen: r.secretSeen === true,
    entries: typeof r.entries === "number" ? r.entries : 0,
  };
}
