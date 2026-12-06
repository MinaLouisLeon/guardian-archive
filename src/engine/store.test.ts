import { describe, expect, it } from "vitest";
import type { StateStorage } from "zustand/middleware";
import { createGameStore, hydrateGameStore, STORAGE_KEY } from "./store";
import { resultFor } from "./rules";

function memoryStorage(initial: Record<string, string> = {}): StateStorage & { data: Record<string, string> } {
  const data = { ...initial };
  return {
    data,
    getItem: (k) => data[k] ?? null,
    setItem: (k, v) => void (data[k] = v),
    removeItem: (k) => void delete data[k],
  };
}

describe("game store persistence", () => {
  it("closing and reopening the page restores the same state", async () => {
    const storage = memoryStorage();
    const first = createGameStore(storage);
    await hydrateGameStore(first);
    first.getState().start();
    first.getState().submit(resultFor(1, "c"));
    first.getState().submit(resultFor(2, "b"));
    const saved = first.getState().game;

    const reopened = createGameStore(storage);
    expect(reopened.getState().hydrated).toBe(false);
    await hydrateGameStore(reopened);
    expect(reopened.getState().hydrated).toBe(true);
    expect(reopened.getState().game).toEqual(saved);
    expect(reopened.getState().game.traces).toEqual([1, 2]);
  });

  it("starts fresh on a corrupt save instead of crashing", async () => {
    const storage = memoryStorage({
      [STORAGE_KEY]: JSON.stringify({ state: { game: { statuses: "nope" } }, version: 1 }),
    });
    const store = createGameStore(storage);
    await hydrateGameStore(store);
    expect(store.getState().hydrated).toBe(true);
    expect(store.getState().game.started).toBe(false);
    expect(store.getState().game.statuses[1]).toBe("open");
  });

  it("starts fresh on an outdated save version", async () => {
    const storage = memoryStorage({
      [STORAGE_KEY]: JSON.stringify({ state: { game: { old: true } }, version: 0 }),
    });
    const store = createGameStore(storage);
    await hydrateGameStore(store);
    expect(store.getState().game.visitOrder).toEqual([]);
  });

  it("reset clears everything and persists the clean state", async () => {
    const storage = memoryStorage();
    const store = createGameStore(storage);
    await hydrateGameStore(store);
    store.getState().submit(resultFor(1, "a"));
    store.getState().reset();
    const reopened = createGameStore(storage);
    await hydrateGameStore(reopened);
    expect(reopened.getState().game.visitOrder).toEqual([]);
  });
});

describe("journey run", () => {
  it("each start begins a new run, and the run is not saved", async () => {
    const storage = memoryStorage();
    const store = createGameStore(storage);
    await hydrateGameStore(store);
    expect(store.getState().run).toBe(0);
    store.getState().start();
    store.getState().reset();
    store.getState().start();
    expect(store.getState().run).toBe(2);
    expect(storage.data[STORAGE_KEY]).not.toContain("run");
  });
});
