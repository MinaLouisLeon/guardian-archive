import type { SeatEntry } from "@mihawk-solutions/sidekick-react";

// Guardian lines for memory 01, Egyptian Arabic. Every line is a [نص مؤقت] placeholder until M4.
// Seat ids are namespaced per memory (m01.*) because one provider carries every memory's script.
export const seats = {
  "m01.station.1": { flow: false, say: { id: "m01.station.1", text: "[نص مؤقت] مقابر الشاطبي، المحطة الأولى." } },
  "m01.station.2": { flow: false, say: { id: "m01.station.2", text: "[نص مؤقت] مقابر الشاطبي، المحطة التانية." } },
  "m01.station.3": { flow: false, say: { id: "m01.station.3", text: "[نص مؤقت] مقابر الشاطبي، المحطة التالتة." } },
  "m01.saved": { flow: false, say: { id: "m01.saved", text: "[نص مؤقت] الذكرى دي اتحفظت." } },
  "m01.lost": { flow: false, say: { id: "m01.lost", text: "[نص مؤقت] الذكرى دي ضاعت." } },
  "m01.trace": { flow: false, say: { id: "m01.trace", text: "[نص مؤقت] أثر 1: خليه معاك." } },
} satisfies Record<string, SeatEntry>;
