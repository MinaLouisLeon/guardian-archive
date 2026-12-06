import type { SeatEntry } from "@mihawk-solutions/sidekick-react";

// Guardian lines for memory 05, Egyptian Arabic. Every line is a [نص مؤقت] placeholder until M4.
// Seat ids are namespaced per memory (m05.*) because one provider carries every memory's script.
export const seats = {
  "m05.station.1": { flow: false, say: { id: "m05.station.1", text: "[نص مؤقت] مبنى البورصة، المحطة الأولى." } },
  "m05.station.2": { flow: false, say: { id: "m05.station.2", text: "[نص مؤقت] مبنى البورصة، المحطة التانية." } },
  "m05.station.3": { flow: false, say: { id: "m05.station.3", text: "[نص مؤقت] مبنى البورصة، المحطة التالتة." } },
  "m05.saved": { flow: false, say: { id: "m05.saved", text: "[نص مؤقت] الذكرى دي اتحفظت." } },
  "m05.lost": { flow: false, say: { id: "m05.lost", text: "[نص مؤقت] الذكرى دي ضاعت." } },
} satisfies Record<string, SeatEntry>;
