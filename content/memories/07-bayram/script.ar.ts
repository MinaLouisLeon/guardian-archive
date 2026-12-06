import type { SeatEntry } from "@mihawk-solutions/sidekick-react";

// Guardian lines for memory 07, Egyptian Arabic. Every line is a [نص مؤقت] placeholder until M4.
// Seat ids are namespaced per memory (m07.*) because one provider carries every memory's script.
export const seats = {
  "m07.station.1": { flow: false, say: { id: "m07.station.1", text: "[نص مؤقت] بيرم التونسي، المحطة الأولى." } },
  "m07.station.2": { flow: false, say: { id: "m07.station.2", text: "[نص مؤقت] بيرم التونسي، المحطة التانية." } },
  "m07.station.3": { flow: false, say: { id: "m07.station.3", text: "[نص مؤقت] بيرم التونسي، المحطة التالتة." } },
  "m07.saved": { flow: false, say: { id: "m07.saved", text: "[نص مؤقت] الذكرى دي اتحفظت." } },
  "m07.lost": { flow: false, say: { id: "m07.lost", text: "[نص مؤقت] الذكرى دي ضاعت." } },
  "m07.trace": { flow: false, say: { id: "m07.trace", text: "[نص مؤقت] أثر 3: خليه معاك." } },
} satisfies Record<string, SeatEntry>;
