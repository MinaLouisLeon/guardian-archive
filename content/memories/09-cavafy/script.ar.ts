import type { SeatEntry } from "@mihawk-solutions/sidekick-react";

// Guardian lines for memory 09, Egyptian Arabic. Every line is a [نص مؤقت] placeholder until M4.
// Seat ids are namespaced per memory (m09.*) because one provider carries every memory's script.
export const seats = {
  "m09.station.1": { flow: false, say: { id: "m09.station.1", text: "[نص مؤقت] كفافيس، المحطة الأولى." } },
  "m09.station.2": { flow: false, say: { id: "m09.station.2", text: "[نص مؤقت] كفافيس، المحطة التانية." } },
  "m09.station.3": { flow: false, say: { id: "m09.station.3", text: "[نص مؤقت] كفافيس، المحطة التالتة." } },
  "m09.saved": { flow: false, say: { id: "m09.saved", text: "[نص مؤقت] الذكرى دي اتحفظت." } },
  "m09.lost": { flow: false, say: { id: "m09.lost", text: "[نص مؤقت] الذكرى دي ضاعت." } },
} satisfies Record<string, SeatEntry>;
