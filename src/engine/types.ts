export type MemoryId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;
export type ChoiceId = "a" | "b" | "c";
export type TraceId = 1 | 2 | 3 | 4;
export type Outcome = "saved" | "lost";
export type MemoryStatus = "locked" | "open" | Outcome;
export type MemoryKind = "place" | "person" | "feeling";
export type EndingId = "erased" | "holed" | "hesitant" | "lastFolder";

/**
 * What a memory hands back to the engine. A memory never knows about any other memory.
 *
 * `choice` is part of the contract (it extends the rule-2 shape `{ memoryId, outcome, trace? }`):
 * links such as 3→4, 10→5 and 12→11 depend on *which* card was picked, and outcome + trace alone
 * cannot tell card ب from card أ. `outcome` and `trace` must agree with graph.json.
 */
export type MemoryResult = {
  memoryId: MemoryId;
  choice: ChoiceId;
  outcome: Outcome;
  trace?: TraceId;
};

export type GraphChoice = { outcome: Outcome; trace?: TraceId; unlocks?: MemoryId[] };

export type GraphMemory = {
  slug: string;
  kind: MemoryKind;
  /** Finishing this memory (either outcome) grows a plant. */
  plant: boolean;
  alwaysUnlocks: MemoryId[];
  choices: Record<ChoiceId, GraphChoice>;
};

export type GraphEnding = { id: EndingId; minSaved: number; maxSaved: number };

export type Graph = {
  version: number;
  initialOpen: MemoryId[];
  departAfter: number;
  totalMemories: number;
  maxPlants: number;
  endings: GraphEnding[];
  secret: { requiredTraces: TraceId[]; appearsOnMemory: MemoryId };
  memories: Record<string, GraphMemory>;
};

export type GameState = {
  statuses: Record<MemoryId, MemoryStatus>;
  /** Memories finished with a result, in the order they were finished. */
  visitOrder: MemoryId[];
  /** Which card was picked in each finished memory. */
  choices: Partial<Record<MemoryId, ChoiceId>>;
  traces: TraceId[];
  /** The visitor pressed «ادخل» at least once. */
  started: boolean;
  /** The guardian has left: the ending is final. */
  departed: boolean;
  /** The secret memory was completed. It never changes the ending. */
  secretSeen: boolean;
  /** Counts memory entries; seeds the card shuffle so it changes from visit to visit. */
  entries: number;
};

export type Ending = {
  id: EndingId;
  saved: number;
  /** Holes at the end: lost memories plus memories never visited. */
  holes: number;
  plants: number;
  secret: boolean;
};
