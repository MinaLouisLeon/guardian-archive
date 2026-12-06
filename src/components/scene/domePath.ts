/**
 * The camera path through dome.glb, as plain numbers (no three.js, so screens can import it cheaply).
 *
 * seat_01 high above Shatby → seat_02 at the dome → seat_03 at the front drum window → (cut) → seat_04
 * inside the museum room under the dome → seat_05 at the relic. seat_06 faces the secret door once the
 * relic is pressed. seat_03 → seat_04 passes through the dome's wall, so it is a cut, never a flight.
 */
export const DOME_PATH = ["seat_01", "seat_02", "seat_03", "seat_04", "seat_05"] as const;
export const CUT_SEGMENT = 2;
export const DOOR_SEAT = "seat_06";

export type Station = { from: number; to: number; t: number };

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function segmentOf(progress: number): { i: number; t: number; seg: number } {
  const last = DOME_PATH.length - 1;
  const seg = clamp01(progress) * last;
  const i = Math.min(Math.floor(seg), last - 1);
  return { i, t: seg - i, seg };
}

/**
 * Which two stations the camera is between for scroll `progress` (0..1), and how far along.
 * With `calm` (reduced motion) it snaps to the nearest station. The cut segment jumps at its midpoint.
 */
export function stationAt(progress: number, calm: boolean): Station {
  const { i, t, seg } = segmentOf(progress);
  if (calm) {
    const k = Math.round(seg);
    return { from: k, to: k, t: 0 };
  }
  if (i === CUT_SEGMENT) {
    const k = t < 0.5 ? i : i + 1;
    return { from: k, to: k, t: 0 };
  }
  return { from: i, to: i + 1, t };
}

/** Opacity (0..1) of a black overlay that hides the cut: full at the jump, gone a quarter-segment away. */
export function cutFade(progress: number): number {
  const { i, t } = segmentOf(progress);
  if (i !== CUT_SEGMENT) return 0;
  return clamp01(1 - Math.abs(t - 0.5) * 4);
}

/** Past the cut: the camera is inside the museum room. */
export function inRoom(progress: number): boolean {
  return segmentOf(progress).seg >= CUT_SEGMENT + 0.5;
}
