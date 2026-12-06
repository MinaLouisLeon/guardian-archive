/**
 * The room "waking up" after the relic is pressed: the camera shakes and the lights flicker, then the crack
 * shows. Plain numbers (no three.js), so the screen can import the duration and tests can check the pattern.
 */

/** How long the room wakes, in ms (reduced motion: a shorter, gentle dim). */
export const WAKE_MS = 2500;
export const WAKE_CALM_MS = 1500;

/** The lights go out during these spans (seconds since the press); a slow return after the last one. */
const DARK: [number, number][] = [
  [0.3, 0.55],
  [0.9, 1.3],
  [1.5, 2.0],
];
const RETURN_FROM = 2.0;
/** "Off" is not black: the room stays faintly readable. */
const DARK_LEVEL = 0.08;

/**
 * Light strength (0..1 of the exported strength) at `t` seconds into the wake. The flicker stays under 3 flashes
 * a second (photosensitivity guidance); with `calm` it is one slow dim and return, no flashing.
 */
export function wakeLight(t: number, calm: boolean): number {
  if (calm) {
    const d = WAKE_CALM_MS / 1000;
    if (t <= 0 || t >= d) return 1;
    return 1 - (1 - 0.35) * Math.sin((Math.PI * t) / d);
  }
  const end = WAKE_MS / 1000;
  if (t <= 0 || t >= end) return 1;
  if (t >= RETURN_FROM) return DARK_LEVEL + (1 - DARK_LEVEL) * ((t - RETURN_FROM) / (end - RETURN_FROM));
  return DARK.some(([a, b]) => t >= a && t < b) ? DARK_LEVEL : 1;
}

/** Camera shake amplitude in meters at `t` seconds: strong at first, fading out. None with `calm`. */
export function wakeShake(t: number, calm: boolean): number {
  const end = WAKE_MS / 1000;
  if (calm || t <= 0 || t >= end) return 0;
  return 0.06 * (1 - t / end) ** 2;
}
