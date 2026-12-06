import { describe, expect, it } from "vitest";
import { guardianSeats } from "../guardian.ar";
import { spokenText, voiceDirections } from "./guardian.voice.ar";

/** Every line id with its bubble text, from the guardian's seats. */
function bubbleTexts(): Map<string, string> {
  const out = new Map<string, string>();
  for (const seat of Object.values(guardianSeats) as { say?: unknown }[]) {
    const says = seat.say === undefined ? [] : Array.isArray(seat.say) ? seat.say : [seat.say];
    for (const line of says as { id: string; text: string }[]) out.set(line.id, line.text);
  }
  return out;
}

describe("guardian voice directions", () => {
  const bubbles = bubbleTexts();

  it("only direct lines that exist", () => {
    for (const id of Object.keys(voiceDirections)) expect(bubbles.has(id), id).toBe(true);
  });

  it("say exactly the bubble's words (tags add only how to say them)", () => {
    for (const [id, direction] of Object.entries(voiceDirections)) {
      expect(spokenText(direction), id).toBe(bubbles.get(id));
    }
  });

  it("use only bracketed tags, never stray brackets", () => {
    for (const [id, direction] of Object.entries(voiceDirections)) {
      expect(spokenText(direction).includes("[") || spokenText(direction).includes("]"), id).toBe(false);
    }
  });
});
