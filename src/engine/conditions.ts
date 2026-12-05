import { holes, isSecretRevealed, canDepart, plants } from "./rules";
import type { GameState } from "./types";

/**
 * Game state exposed to Sidekick as `if: { custom: "<name>" }` conditions, so the guardian's lines
 * change with what happened. `getGame` is read on every call, so the conditions are always live.
 */
export function createConditions(getGame: () => GameState): Record<string, () => boolean> {
  const last = () => {
    const g = getGame();
    const id = g.visitOrder[g.visitOrder.length - 1];
    return id === undefined ? undefined : g.statuses[id];
  };
  return {
    lastLost: () => last() === "lost",
    lastSaved: () => last() === "saved",
    hasHoles: () => holes(getGame()) > 0,
    hasPlants: () => plants(getGame()) > 0,
    hasTraces: () => getGame().traces.length > 0,
    secretRevealed: () => isSecretRevealed(getGame()),
    canDepart: () => canDepart(getGame()),
  };
}
