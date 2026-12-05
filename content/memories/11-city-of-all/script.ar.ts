import type { SeatEntry } from "@mihawk-solutions/sidekick-react";

// Guardian lines for memory 11, Egyptian Arabic. Every line is a [نص مؤقت] placeholder until M4.
// Seat ids are namespaced per memory (m11.*) because one provider carries every memory's script.
export const seats = {
  "m11.station.1": { flow: false, say: { id: "m11.station.1", text: "[نص مؤقت] مدينة الجميع، المحطة الأولى." } },
  "m11.station.2": { flow: false, say: { id: "m11.station.2", text: "[نص مؤقت] مدينة الجميع، المحطة التانية." } },
  "m11.station.3": { flow: false, say: { id: "m11.station.3", text: "[نص مؤقت] مدينة الجميع، المحطة التالتة." } },
  "m11.saved": { flow: false, say: { id: "m11.saved", text: "[نص مؤقت] الذكرى دي اتحفظت." } },
  "m11.lost": { flow: false, say: { id: "m11.lost", text: "[نص مؤقت] الذكرى دي ضاعت." } },
} satisfies Record<string, SeatEntry>;
