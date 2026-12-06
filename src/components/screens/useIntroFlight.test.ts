import { describe, expect, it } from "vitest";
import { ease, NO_LINE_MS, PAUSE_MS, waitFor } from "./useIntroFlight";

describe("dome intro flight", () => {
  it("waits while the guardian speaks, moves on soon after the line ends", () => {
    expect(waitFor("speaking")).toBeNull();
    expect(waitFor("done")).toBe(PAUSE_MS);
  });

  it("never gets stuck at a station whose line does not start", () => {
    expect(waitFor("waiting")).toBe(NO_LINE_MS);
  });

  it("each flight starts and lands exactly on the stations", () => {
    expect(ease(0)).toBe(0);
    expect(ease(1)).toBe(1);
    expect(ease(0.5)).toBeCloseTo(0.5);
  });
});
