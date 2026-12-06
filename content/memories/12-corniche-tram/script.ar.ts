import type { SeatEntry } from "@mihawk-solutions/sidekick-react";

// Guardian lines for memory 12, Egyptian Arabic. Every line is a [نص مؤقت] placeholder until M4.
// Seat ids are namespaced per memory (m12.*) because one provider carries every memory's script.
export const seats = {
  "m12.station.1": { flow: false, say: { id: "m12.station.1", text: "[نص مؤقت] الكورنيش والترام، المحطة الأولى." } },
  "m12.station.2": { flow: false, say: { id: "m12.station.2", text: "[نص مؤقت] الكورنيش والترام، المحطة التانية." } },
  "m12.station.3": { flow: false, say: { id: "m12.station.3", text: "[نص مؤقت] الكورنيش والترام، المحطة التالتة." } },
  "m12.saved": { flow: false, say: { id: "m12.saved", text: "[نص مؤقت] الذكرى دي اتحفظت." } },
  "m12.lost": { flow: false, say: { id: "m12.lost", text: "[نص مؤقت] الذكرى دي ضاعت." } },
} satisfies Record<string, SeatEntry>;
