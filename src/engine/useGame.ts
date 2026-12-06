"use client";

import { useGameStore } from "./store";

/** The game state, plus whether the save has been read yet. Render nothing state-dependent until `ready`. */
export function useGame() {
  const game = useGameStore((s) => s.game);
  const ready = useGameStore((s) => s.hydrated);
  return { game, ready };
}
