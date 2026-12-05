import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { graph, MEMORY_IDS } from "../src/engine/graph";
import type { Line, SeatEntry } from "@mihawk-solutions/sidekick-react";
import { guardianSeats } from "./guardian.ar";
import { memories, memorySeats, script } from "./registry";
import { seats as templateSeats } from "./memories/_template/script.ar";

const dir = join(__dirname, "memories");
const prefix = (id: number) => `m${String(id).padStart(2, "0")}.`;

function linesOf(entry: SeatEntry): Line[] {
  const say = entry.say === undefined ? [] : Array.isArray(entry.say) ? entry.say : [entry.say];
  return say;
}

describe("memory content matches graph.json", () => {
  for (const id of MEMORY_IDS) {
    const def = memories[id];
    const node = graph.memories[String(id)];

    it(`memory ${id}: id, slug, kind and folder name agree with the graph`, () => {
      expect(def.id).toBe(id);
      expect(def.slug).toBe(node.slug);
      expect(def.kind).toBe(node.kind);
      expect(readdirSync(dir)).toContain(`${String(id).padStart(2, "0")}-${node.slug}`);
    });

    it(`memory ${id}: has exactly the choices a, b, c from the graph`, () => {
      expect(def.choices.map((c) => c.id).sort()).toEqual(["a", "b", "c"]);
      expect(Object.keys(node.choices).sort()).toEqual(["a", "b", "c"]);
      for (const c of def.choices) expect(c.label.trim().length).toBeGreaterThan(0);
    });

    it(`memory ${id}: stations point at existing guardian lines and numbered seats`, () => {
      expect(def.stations.length).toBeGreaterThan(0);
      def.stations.forEach((s, i) => {
        expect(s.seat).toBe(`seat_${String(i + 1).padStart(2, "0")}`);
        expect(memorySeats[s.line], s.line).toBeDefined();
      });
      for (const h of def.hotspots) {
        expect(h.station).toBeGreaterThanOrEqual(1);
        expect(h.station).toBeLessThanOrEqual(def.stations.length);
      }
    });

    it(`memory ${id}: has saved/lost lines, and a trace line when a card gives a trace`, () => {
      expect(memorySeats[`${prefix(id)}saved`]).toBeDefined();
      expect(memorySeats[`${prefix(id)}lost`]).toBeDefined();
      const hasTrace = Object.values(node.choices).some((c) => c.trace !== undefined);
      expect(memorySeats[`${prefix(id)}trace`] !== undefined).toBe(hasTrace);
    });

    it(`memory ${id}: only uses its own namespace`, () => {
      const own = Object.keys(memorySeats).filter((k) => k.startsWith(prefix(id)));
      expect(own.length).toBeGreaterThanOrEqual(def.stations.length + 2);
    });
  }
});

describe("merged guardian script", () => {
  it("seat ids are unique across all scripts", () => {
    const all = [...Object.keys(guardianSeats), ...Object.keys(memorySeats)];
    expect(new Set(all).size).toBe(all.length);
    expect(Object.keys(script.seats)).toHaveLength(all.length);
  });

  it("line ids are unique across all scripts", () => {
    const ids = Object.values(script.seats).flatMap((entry) => linesOf(entry).map((l) => l.id));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("memory seats are all namespaced by their memory", () => {
    for (const key of Object.keys(memorySeats)) expect(key).toMatch(/^m(0[1-9]|1[0-2])\./);
  });

  it("every `custom` condition used in a script exists in the engine", async () => {
    const { createConditions } = await import("../src/engine/conditions");
    const { createInitialState } = await import("../src/engine/rules");
    const known = Object.keys(createConditions(() => createInitialState()));
    const used = Object.values(script.seats).flatMap((e) =>
      linesOf(e).flatMap((l) => (l.if?.custom ? [l.if.custom] : [])),
    );
    for (const name of used) expect(known).toContain(name);
  });

  it("all user-facing text is Arabic", () => {
    for (const entry of Object.values(script.seats)) {
      for (const l of linesOf(entry)) expect(l.text).toMatch(/[؀-ۿ]/);
    }
    for (const def of Object.values(memories)) {
      expect(def.title).toMatch(/[؀-ۿ]/);
      for (const c of def.choices) expect(c.label).toMatch(/[؀-ۿ]/);
      for (const s of def.stations) expect(s.caption).toMatch(/[؀-ۿ]/);
    }
  });
});

describe("_template", () => {
  it("has memory.json and script.ar.ts with the same shape as a real memory", () => {
    const tpl = JSON.parse(readFileSync(join(dir, "_template", "memory.json"), "utf8"));
    expect(Object.keys(tpl).sort()).toEqual(Object.keys(memories[1]).sort());
    expect(tpl.choices.map((c: { id: string }) => c.id)).toEqual(["a", "b", "c"]);
    expect(Object.keys(templateSeats).every((k) => k.startsWith("m00."))).toBe(true);
  });
});
