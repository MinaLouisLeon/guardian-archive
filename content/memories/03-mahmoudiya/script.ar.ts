import type { SeatEntry } from "@mihawk-solutions/sidekick-react";

// Guardian lines for memory 03, Egyptian Arabic. Every line is a [نص مؤقت] placeholder until M4.
// Seat ids are namespaced per memory (m03.*) because one provider carries every memory's script.
export const seats = {
  "m03.station.1": { flow: false, say: { id: "m03.station.1", text: "[نص مؤقت] ترعة المحمودية، المحطة الأولى." } },
  "m03.station.2": { flow: false, say: { id: "m03.station.2", text: "[نص مؤقت] ترعة المحمودية، المحطة التانية." } },
  "m03.station.3": { flow: false, say: { id: "m03.station.3", text: "[نص مؤقت] ترعة المحمودية، المحطة التالتة." } },
  "m03.saved": { flow: false, say: { id: "m03.saved", text: "[نص مؤقت] الذكرى دي اتحفظت." } },
  "m03.lost": { flow: false, say: { id: "m03.lost", text: "[نص مؤقت] الذكرى دي ضاعت." } },
} satisfies Record<string, SeatEntry>;
