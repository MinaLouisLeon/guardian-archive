import { describe, expect, it } from "vitest";
import { createConditions } from "./conditions";
import { createInitialState, onResult, resultFor } from "./rules";
import type { GameState } from "./types";

function live(initial: GameState) {
  let game = initial;
  return {
    conditions: createConditions(() => game),
    apply: (id: Parameters<typeof resultFor>[0], c: Parameters<typeof resultFor>[1]) => {
      game = onResult(game, resultFor(id, c));
    },
  };
}

describe("custom conditions", () => {
  it("all false on a fresh game", () => {
    const { conditions } = live(createInitialState());
    for (const [name, fn] of Object.entries(conditions)) expect(fn(), name).toBe(false);
  });

  it("follow the last finished memory, live", () => {
    const { conditions, apply } = live(createInitialState());
    apply(1, "b");
    expect(conditions.lastLost()).toBe(true);
    expect(conditions.lastSaved()).toBe(false);
    expect(conditions.hasHoles()).toBe(true);
    expect(conditions.hasPlants()).toBe(true);
    apply(2, "a");
    expect(conditions.lastLost()).toBe(false);
    expect(conditions.lastSaved()).toBe(true);
  });

  it("expose traces, the secret and the depart button", () => {
    const { conditions, apply } = live(createInitialState());
    apply(1, "c");
    expect(conditions.hasTraces()).toBe(true);
    expect(conditions.secretRevealed()).toBe(false);
    apply(2, "b");
    apply(7, "b");
    apply(8, "b");
    expect(conditions.secretRevealed()).toBe(true);
    expect(conditions.canDepart()).toBe(false);
    apply(3, "a");
    apply(12, "a");
    expect(conditions.canDepart()).toBe(true);
  });
});
