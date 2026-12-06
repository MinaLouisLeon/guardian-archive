import { describe, expect, it } from "vitest";
import { CUT_SEGMENT, DOME_PATH, cutFade, inRoom, stationAt } from "./domePath";

const last = DOME_PATH.length - 1;
const at = (seg: number) => seg / last; // progress for a position measured in segments

describe("dome camera path", () => {
  it("starts at seat_01 and ends at the last seat", () => {
    expect(stationAt(0, false)).toEqual({ from: 0, to: 1, t: 0 });
    expect(stationAt(1, false)).toEqual({ from: last - 1, to: last, t: 1 });
    expect(stationAt(-1, false)).toEqual(stationAt(0, false));
    expect(stationAt(2, false)).toEqual(stationAt(1, false));
  });

  it("flies between stations outside the cut", () => {
    expect(stationAt(at(0.5), false)).toEqual({ from: 0, to: 1, t: 0.5 });
    expect(stationAt(at(3.25), false)).toEqual({ from: 3, to: 4, t: 0.25 });
  });

  it("never flies through the ground: the cut segment jumps at its midpoint", () => {
    expect(stationAt(at(CUT_SEGMENT + 0.49), false)).toEqual({ from: CUT_SEGMENT, to: CUT_SEGMENT, t: 0 });
    expect(stationAt(at(CUT_SEGMENT + 0.51), false)).toEqual({ from: CUT_SEGMENT + 1, to: CUT_SEGMENT + 1, t: 0 });
  });

  it("calm mode snaps to the nearest station", () => {
    expect(stationAt(at(1.4), true)).toEqual({ from: 1, to: 1, t: 0 });
    expect(stationAt(at(1.6), true)).toEqual({ from: 2, to: 2, t: 0 });
  });

  it("fades to black only around the cut", () => {
    expect(cutFade(at(1.5))).toBe(0);
    expect(cutFade(at(CUT_SEGMENT + 0.5))).toBe(1);
    expect(cutFade(at(CUT_SEGMENT + 0.2))).toBe(0);
    expect(cutFade(at(CUT_SEGMENT + 0.375))).toBeCloseTo(0.5);
  });

  it("knows when the camera is inside the room", () => {
    expect(inRoom(at(CUT_SEGMENT + 0.4))).toBe(false);
    expect(inRoom(at(CUT_SEGMENT + 0.5))).toBe(true);
    expect(inRoom(1)).toBe(true);
  });
});
