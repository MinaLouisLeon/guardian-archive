import type { SeatEntry } from "@mihawk-solutions/sidekick-react";

// Guardian lines for memory 06, Egyptian Arabic. Every line is a [نص مؤقت] placeholder until M4.
// Seat ids are namespaced per memory (m06.*) because one provider carries every memory's script.
export const seats = {
  "m06.station.1": { flow: false, say: { id: "m06.station.1", text: "[نص مؤقت] الميناء الشرقي الغارق، المحطة الأولى." } },
  "m06.station.2": { flow: false, say: { id: "m06.station.2", text: "[نص مؤقت] الميناء الشرقي الغارق، المحطة التانية." } },
  "m06.station.3": { flow: false, say: { id: "m06.station.3", text: "[نص مؤقت] الميناء الشرقي الغارق، المحطة التالتة." } },
  "m06.saved": { flow: false, say: { id: "m06.saved", text: "[نص مؤقت] الذكرى دي اتحفظت." } },
  "m06.lost": { flow: false, say: { id: "m06.lost", text: "[نص مؤقت] الذكرى دي ضاعت." } },
} satisfies Record<string, SeatEntry>;
