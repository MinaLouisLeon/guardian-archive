import type { SeatEntry } from "@mihawk-solutions/sidekick-react";

// Guardian lines for memory 08, Egyptian Arabic. Every line is a [نص مؤقت] placeholder until M4.
// Seat ids are namespaced per memory (m08.*) because one provider carries every memory's script.
export const seats = {
  "m08.station.1": { flow: false, say: { id: "m08.station.1", text: "[نص مؤقت] سيد درويش، المحطة الأولى." } },
  "m08.station.2": { flow: false, say: { id: "m08.station.2", text: "[نص مؤقت] سيد درويش، المحطة التانية." } },
  "m08.station.3": { flow: false, say: { id: "m08.station.3", text: "[نص مؤقت] سيد درويش، المحطة التالتة." } },
  "m08.saved": { flow: false, say: { id: "m08.saved", text: "[نص مؤقت] الذكرى دي اتحفظت." } },
  "m08.lost": { flow: false, say: { id: "m08.lost", text: "[نص مؤقت] الذكرى دي ضاعت." } },
  "m08.trace": { flow: false, say: { id: "m08.trace", text: "[نص مؤقت] أثر 4: خليه معاك." } },
} satisfies Record<string, SeatEntry>;
