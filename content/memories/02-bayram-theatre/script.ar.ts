import type { SeatEntry } from "@mihawk-solutions/sidekick-react";

// Guardian lines for memory 02, Egyptian Arabic. Every line is a [نص مؤقت] placeholder until M4.
// Seat ids are namespaced per memory (m02.*) because one provider carries every memory's script.
export const seats = {
  "m02.station.1": { flow: false, say: { id: "m02.station.1", text: "[نص مؤقت] مسرح بيرم التونسي، المحطة الأولى." } },
  "m02.station.2": { flow: false, say: { id: "m02.station.2", text: "[نص مؤقت] مسرح بيرم التونسي، المحطة التانية." } },
  "m02.station.3": { flow: false, say: { id: "m02.station.3", text: "[نص مؤقت] مسرح بيرم التونسي، المحطة التالتة." } },
  "m02.saved": { flow: false, say: { id: "m02.saved", text: "[نص مؤقت] الذكرى دي اتحفظت." } },
  "m02.lost": { flow: false, say: { id: "m02.lost", text: "[نص مؤقت] الذكرى دي ضاعت." } },
  "m02.trace": { flow: false, say: { id: "m02.trace", text: "[نص مؤقت] أثر 2: خليه معاك." } },
} satisfies Record<string, SeatEntry>;
