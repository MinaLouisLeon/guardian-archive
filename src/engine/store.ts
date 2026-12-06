import { create } from "zustand";
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";
import {
  completeSecret,
  createInitialState,
  depart,
  enterMemory,
  markStarted,
  onResult,
  parseState,
  unlock,
} from "./rules";
import type { GameState, MemoryId, MemoryResult } from "./types";

export const STORAGE_KEY = "guardian-archive:game";
/** Bump when GameState changes shape; `migrate` decides what survives. The shape moves through M6. */
export const STORAGE_VERSION = 1;

export type GameStore = {
  game: GameState;
  /** False on the server and until localStorage has been read: gate state-dependent UI on it. */
  hydrated: boolean;
  /**
   * Which journey this is on this page load: `start()` bumps it. Pages key their local state on it, because
   * with `cacheComponents` Next keeps a page you leave alive (hidden, state intact) instead of unmounting it.
   * Not saved: only `game` is persisted.
   */
  run: number;
  start: () => void;
  /** Call from a click handler when a memory is entered (seeds the card shuffle). */
  enter: () => void;
  submit: (result: MemoryResult) => void;
  depart: () => void;
  finishSecret: () => void;
  reset: () => void;
  /** Debug only. */
  devUnlock: (id: MemoryId) => void;
  devSetGame: (game: GameState) => void;
};

/** A factory so tests can pass their own storage. The app uses the default instance below. */
export function createGameStore(storage?: StateStorage) {
  return create<GameStore>()(
    persist(
      (set) => ({
        game: createInitialState(),
        hydrated: false,
        run: 0,
        start: () => set((s) => ({ game: markStarted(s.game), run: s.run + 1 })),
        enter: () => set((s) => ({ game: enterMemory(s.game) })),
        submit: (result) => set((s) => ({ game: onResult(s.game, result) })),
        depart: () => set((s) => ({ game: depart(s.game) })),
        finishSecret: () => set((s) => ({ game: completeSecret(s.game) })),
        reset: () => set({ game: createInitialState() }),
        devUnlock: (id) => set((s) => ({ game: unlock(s.game, id) })),
        devSetGame: (game) => set({ game }),
      }),
      {
        name: STORAGE_KEY,
        version: STORAGE_VERSION,
        // localStorage is read in an effect (see hydrateGameStore), never during render,
        // so the server and the first client render both show the initial state.
        skipHydration: true,
        storage: createJSONStorage(() => storage ?? localStorage),
        partialize: (s) => ({ game: s.game }),
        migrate: (persisted) => ({ game: parseState((persisted as { game?: unknown })?.game) ?? createInitialState() }),
        merge: (persisted, current) => ({
          ...current,
          game: parseState((persisted as { game?: unknown } | undefined)?.game) ?? current.game,
        }),
      },
    ),
  );
}

export type GameStoreApi = ReturnType<typeof createGameStore>;

/** Reads the save and flips `hydrated`. Call once, from an effect. */
export async function hydrateGameStore(store: GameStoreApi): Promise<void> {
  try {
    await store.persist.rehydrate();
  } finally {
    store.setState({ hydrated: true });
  }
}

export const useGameStore = createGameStore();
