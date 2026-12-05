import { describe, expect, it } from "vitest";
import { graph, MEMORY_IDS } from "./graph";
import {
  canDepart,
  completeSecret,
  computeEnding,
  createInitialState,
  depart,
  finalHoles,
  holes,
  isComplete,
  isSecretRevealed,
  onResult,
  parseState,
  plants,
  resultFor,
  shouldAutoDepart,
  shuffled,
  unlock,
  visitedCount,
} from "./rules";
import type { ChoiceId, EndingId, GameState, MemoryId } from "./types";

type Pick = [MemoryId, ChoiceId];

/** Plays picks in order through the real engine. */
function play(picks: Pick[], from: GameState = createInitialState()): GameState {
  return picks.reduce((s, [id, choice]) => onResult(s, resultFor(id, choice)), from);
}

/** A state with only `id` open and everything else locked: isolates what one result unlocks. */
function onlyOpen(id: MemoryId): GameState {
  const s = createInitialState();
  const statuses = { ...s.statuses };
  for (const m of MEMORY_IDS) statuses[m] = m === id ? "open" : "locked";
  return { ...s, statuses };
}

function opened(before: GameState, after: GameState): MemoryId[] {
  return MEMORY_IDS.filter((id) => before.statuses[id] === "locked" && after.statuses[id] === "open");
}

/** docs/02-story-map.md, "خريطة الروابط", transcribed row by row. */
const ALWAYS: Record<MemoryId, MemoryId[]> = {
  1: [2, 3, 12],
  2: [7],
  3: [10],
  4: [5],
  5: [],
  6: [],
  7: [8],
  8: [11],
  9: [5],
  10: [9],
  11: [9],
  12: [6],
};
const BY_CHOICE_B: Partial<Record<MemoryId, MemoryId[]>> = { 2: [8], 3: [4], 10: [5], 12: [11] };

describe("initial state", () => {
  it("opens only memory 1", () => {
    const s = createInitialState();
    expect(MEMORY_IDS.filter((id) => s.statuses[id] === "open")).toEqual([1]);
    expect(MEMORY_IDS.filter((id) => s.statuses[id] === "locked")).toHaveLength(11);
    expect(s.traces).toEqual([]);
    expect(holes(s)).toBe(0);
    expect(plants(s)).toBe(0);
  });
});

describe("unlock links (story map table)", () => {
  for (const id of MEMORY_IDS) {
    for (const choice of ["a", "b", "c"] as const) {
      it(`${id}${choice} opens exactly the linked folders`, () => {
        const before = onlyOpen(id);
        const after = onResult(before, resultFor(id, choice));
        const expected = new Set<MemoryId>(ALWAYS[id]);
        if (choice === "b") for (const m of BY_CHOICE_B[id] ?? []) expected.add(m);
        expect(new Set(opened(before, after))).toEqual(expected);
      });
    }
  }

  it("choice-only links do not fire for the other cards", () => {
    for (const [idStr, targets] of Object.entries(BY_CHOICE_B)) {
      const id = Number(idStr) as MemoryId;
      for (const choice of ["a", "c"] as const) {
        const after = onResult(onlyOpen(id), resultFor(id, choice));
        for (const t of targets!) {
          if (!ALWAYS[id].includes(t)) expect(after.statuses[t]).toBe("locked");
        }
      }
    }
  });

  it("unlock never touches a saved or lost memory", () => {
    let s = play([[1, "a"]]);
    s = play([[2, "a"]], s);
    s = play([[3, "c"]], s);
    expect(unlock(s, 2).statuses[2]).toBe("saved");
    expect(unlock(s, 3).statuses[3]).toBe("lost");
    expect(unlock(s, 7)).toBe(s); // already open: same object
  });

  it("a link to an already finished memory leaves its result alone", () => {
    // 3b → 4 → 5, and 10 → 9 → 5: 5 can be finished before another link reaches it again.
    let s = play([[1, "a"], [3, "b"], [4, "a"], [5, "c"]]);
    expect(s.statuses[5]).toBe("lost");
    s = play([[10, "b"]], s); // 10b unlocks 5 again
    expect(s.statuses[5]).toBe("lost");
  });

  it("every memory is reachable from memory 1", () => {
    const seen = new Set<MemoryId>(graph.initialOpen);
    const queue = [...graph.initialOpen];
    while (queue.length) {
      const id = queue.shift()!;
      const node = graph.memories[String(id)];
      const targets = [...node.alwaysUnlocks, ...Object.values(node.choices).flatMap((c) => c.unlocks ?? [])];
      for (const t of targets) {
        if (seen.has(t)) continue;
        seen.add(t);
        queue.push(t);
      }
    }
    expect([...seen].sort((a, b) => a - b)).toEqual([...MEMORY_IDS]);
  });
});

describe("results", () => {
  it("records outcome, order and choice", () => {
    const s = play([[1, "b"], [2, "a"]]);
    expect(s.statuses[1]).toBe("lost");
    expect(s.statuses[2]).toBe("saved");
    expect(s.visitOrder).toEqual([1, 2]);
    expect(s.choices).toEqual({ 1: "b", 2: "a" });
    expect(visitedCount(s)).toBe(2);
  });

  it("a result is final: replaying changes nothing", () => {
    const s = play([[1, "c"]]);
    expect(onResult(s, resultFor(1, "b"))).toBe(s); // would be lost; stays saved
    expect(s.statuses[1]).toBe("saved");
    expect(visitedCount(onResult(s, resultFor(1, "c")))).toBe(1);
  });

  it("throws on a locked memory, a wrong outcome or a missing trace", () => {
    const s = createInitialState();
    expect(() => onResult(s, resultFor(2, "a"))).toThrow(/locked/);
    expect(() => onResult(s, { memoryId: 1, choice: "a", outcome: "lost" })).toThrow(/disagrees/);
    expect(() => onResult(s, { memoryId: 1, choice: "c", outcome: "saved" })).toThrow(/disagrees/);
    expect(() => onResult(s, { memoryId: 1, choice: "d" as ChoiceId, outcome: "saved" })).toThrow(/no choice/);
  });

  it("holes count lost memories only, until the end", () => {
    const s = play([[1, "b"], [2, "c"], [3, "a"]]);
    expect(holes(s)).toBe(2);
    expect(finalHoles(s)).toBe(12 - 1); // one saved; nine never visited count as lost
  });
});

describe("plants", () => {
  it("come only from memories 1, 6 and 12, with either outcome", () => {
    expect(plants(play([[1, "a"]]))).toBe(1);
    expect(plants(play([[1, "b"]]))).toBe(1);
    expect(plants(play([[1, "a"], [2, "a"], [3, "a"]]))).toBe(1);
  });

  it("grow to 3 and no further", () => {
    const s = play([[1, "a"], [12, "c"], [6, "b"]]);
    expect(plants(s)).toBe(3);
    expect(plants(play([[1, "a"], [12, "a"], [6, "a"], [2, "a"], [7, "a"]]))).toBe(3);
  });

  it("the sea memories are exactly 1, 6 and 12", () => {
    const sea = MEMORY_IDS.filter((id) => graph.memories[String(id)].plant);
    expect(sea).toEqual([1, 6, 12]);
  });
});

describe("traces and the secret", () => {
  it("only the four trace cards give a trace", () => {
    const withTrace: [MemoryId, ChoiceId, number][] = [
      [1, "c", 1],
      [2, "b", 2],
      [7, "b", 3],
      [8, "b", 4],
    ];
    const traceCards = MEMORY_IDS.flatMap((id) =>
      (["a", "b", "c"] as const)
        .filter((c) => graph.memories[String(id)].choices[c].trace !== undefined)
        .map((c) => [id, c, graph.memories[String(id)].choices[c].trace] as [MemoryId, ChoiceId, number]),
    );
    expect(traceCards).toEqual(withTrace);
  });

  it("stays hidden at 3 traces and appears at the 4th", () => {
    let s = play([[1, "c"], [2, "b"], [7, "b"]]);
    expect(s.traces).toEqual([1, 2, 3]);
    expect(isSecretRevealed(s)).toBe(false);
    expect(() => completeSecret(s)).toThrow();
    s = play([[8, "b"]], s);
    expect(s.traces).toEqual([1, 2, 3, 4]);
    expect(isSecretRevealed(s)).toBe(true);
  });

  it("a trace is never counted twice", () => {
    const s = play([[1, "c"]]);
    expect(s.traces).toEqual([1]);
  });

  it("completing the secret changes neither the count nor the ending", () => {
    const s = play([[1, "c"], [2, "b"], [7, "b"], [8, "b"]]);
    const done = completeSecret(s);
    expect(done.secretSeen).toBe(true);
    expect(visitedCount(done)).toBe(visitedCount(s));
    expect(computeEnding(done).id).toBe(computeEnding(s).id);
    expect(computeEnding(done).saved).toBe(computeEnding(s).saved);
    expect(computeEnding(done).secret).toBe(true);
    expect(computeEnding(s).secret).toBe(false);
  });
});

describe("departing", () => {
  const six: Pick[] = [[1, "a"], [2, "a"], [3, "a"], [12, "a"], [7, "a"], [10, "a"]];

  it("is not offered before 6 finished memories", () => {
    const five = play(six.slice(0, 5));
    expect(canDepart(five)).toBe(false);
    expect(() => depart(five)).toThrow();
  });

  it("is offered at 6", () => {
    const s = play(six);
    expect(canDepart(s)).toBe(true);
    expect(depart(s).departed).toBe(true);
    expect(canDepart(depart(s))).toBe(false);
  });

  it("happens on its own at 12, not at 11", () => {
    const eleven = play([[1, "a"], [2, "a"], [3, "b"], [12, "a"], [6, "a"], [7, "a"], [8, "a"], [11, "a"], [10, "a"], [9, "a"], [4, "a"]]);
    expect(visitedCount(eleven)).toBe(11);
    expect(shouldAutoDepart(eleven)).toBe(false);
    const all = play([[5, "a"]], eleven);
    expect(isComplete(all)).toBe(true);
    expect(shouldAutoDepart(all)).toBe(true);
  });
});

/** Every one of the 12 finished, through links only; `lost` lists the memories that end lost. */
function playAll(lost: MemoryId[]): GameState {
  const order: MemoryId[] = [1, 2, 3, 12, 6, 7, 8, 11, 10, 9, 4, 5];
  return order.reduce((s, id) => {
    const choice: ChoiceId = lost.includes(id) ? "c" : id === 3 ? "b" : "a";
    return onResult(s, resultFor(id, choice));
  }, createInitialState());
}

describe("endings through real paths", () => {
  it("the whole story can be played: 12 saved needs 3b (the only way to reach 4)", () => {
    const s = playAll([]);
    expect(isComplete(s)).toBe(true);
    expect(shouldAutoDepart(s)).toBe(true);
    const e = computeEnding(s);
    expect(e).toMatchObject({ id: "lastFolder", saved: 12, holes: 0, plants: 3 });
    // Without 3b, memory 4 stays locked: 12 saved is impossible.
    const without3b = play([[1, "a"], [3, "a"]]);
    expect(without3b.statuses[4]).toBe("locked");
  });

  it("المدينة الممحوّة: 6 visited, none saved", () => {
    const s = play([[1, "b"], [2, "c"], [3, "c"], [12, "c"], [7, "c"], [10, "c"]]);
    expect(canDepart(s)).toBe(true);
    expect(computeEnding(depart(s))).toMatchObject({ id: "erased", saved: 0, holes: 12 });
  });

  it("الذاكرة المثقوبة: 6 visited, all saved", () => {
    const s = play([[1, "a"], [2, "a"], [3, "a"], [12, "a"], [7, "a"], [10, "a"]]);
    expect(computeEnding(depart(s))).toMatchObject({ id: "holed", saved: 6, holes: 6 });
  });

  it("الحارس المتردد: all 12 visited, two lost", () => {
    const s = playAll([5, 9]);
    expect(computeEnding(s)).toMatchObject({ id: "hesitant", saved: 10, holes: 2 });
  });

  it("المجلد الأخير: all 12 saved", () => {
    expect(computeEnding(playAll([])).id).toBe("lastFolder");
  });

  it("unvisited memories count as lost", () => {
    const s = play([[1, "a"], [2, "a"], [3, "a"], [12, "a"], [7, "a"], [10, "a"]]);
    expect(holes(s)).toBe(0); // none lost so far…
    expect(computeEnding(depart(s)).holes).toBe(6); // …but six never visited
  });
});

describe("ending bands", () => {
  function withSaved(k: number): GameState {
    const s = createInitialState();
    const statuses = { ...s.statuses };
    MEMORY_IDS.forEach((id, i) => (statuses[id] = i < k ? "saved" : "lost"));
    return { ...s, statuses };
  }
  const expected: [number, EndingId][] = [
    [0, "erased"],
    [4, "erased"],
    [5, "holed"],
    [8, "holed"],
    [9, "hesitant"],
    [11, "hesitant"],
    [12, "lastFolder"],
  ];
  for (const [saved, id] of expected) {
    it(`${saved} saved → ${id}`, () => {
      expect(computeEnding(withSaved(saved)).id).toBe(id);
    });
  }

  it("the bands cover 0..12 with no gap and no overlap", () => {
    for (let k = 0; k <= 12; k++) {
      expect(graph.endings.filter((e) => k >= e.minSaved && k <= e.maxSaved)).toHaveLength(1);
    }
  });
});

describe("persistence helpers", () => {
  it("parseState round-trips a played state through JSON", () => {
    const s = play([[1, "c"], [2, "b"], [3, "b"]]);
    expect(parseState(JSON.parse(JSON.stringify(s)))).toEqual(s);
  });

  it("parseState rejects a corrupt or incomplete save", () => {
    expect(parseState(null)).toBeNull();
    expect(parseState({})).toBeNull();
    expect(parseState({ statuses: { 1: "open" }, visitOrder: [], traces: [] })).toBeNull();
    const bad = JSON.parse(JSON.stringify(createInitialState()));
    bad.statuses[3] = "haunted";
    expect(parseState(bad)).toBeNull();
    bad.statuses[3] = "locked";
    bad.traces = [9];
    expect(parseState(bad)).toBeNull();
  });
});

describe("card shuffle", () => {
  it("is deterministic per seed, keeps every card, and varies across seeds", () => {
    const cards: ChoiceId[] = ["a", "b", "c"];
    expect(shuffled(cards, 7)).toEqual(shuffled(cards, 7));
    for (let seed = 0; seed < 20; seed++) expect([...shuffled(cards, seed)].sort()).toEqual(cards);
    const orders = new Set(Array.from({ length: 30 }, (_, i) => shuffled(cards, i).join("")));
    expect(orders.size).toBeGreaterThan(1);
  });
});
