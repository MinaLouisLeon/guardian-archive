import { describe, expect, it } from "vitest";
import { WAKE_CALM_MS, WAKE_MS, wakeLight, wakeShake } from "./wake";

const end = WAKE_MS / 1000;

describe("room wake", () => {
  it("starts and ends at full light", () => {
    expect(wakeLight(0, false)).toBe(1);
    expect(wakeLight(end, false)).toBe(1);
    expect(wakeLight(WAKE_CALM_MS / 1000, true)).toBe(1);
  });

  it("flickers fewer than 3 times in any second", () => {
    const darkStarts: number[] = [];
    let prev = 1;
    for (let t = 0; t <= end; t += 0.01) {
      const k = wakeLight(t, false);
      if (k < 0.5 && prev >= 0.5) darkStarts.push(t);
      prev = k;
    }
    expect(darkStarts.length).toBeGreaterThanOrEqual(3);
    for (let i = 0; i + 2 < darkStarts.length; i++) expect(darkStarts[i + 2] - darkStarts[i]).toBeGreaterThan(1);
  });

  it("never flashes with reduced motion: one smooth dim", () => {
    let prev = 1;
    let rising = false;
    for (let t = 0; t <= WAKE_CALM_MS / 1000; t += 0.01) {
      const k = wakeLight(t, true);
      if (k > prev + 1e-9) rising = true;
      else if (rising) expect(k).toBeGreaterThanOrEqual(prev - 1e-9);
      prev = k;
    }
  });

  it("shakes only while waking, fading, and never with reduced motion", () => {
    expect(wakeShake(0.1, false)).toBeGreaterThan(wakeShake(2, false));
    expect(wakeShake(end, false)).toBe(0);
    expect(wakeShake(0.5, true)).toBe(0);
  });
});
