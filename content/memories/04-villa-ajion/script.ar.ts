import type { SeatEntry } from "@mihawk-solutions/sidekick-react";

// Guardian lines for memory 04, Egyptian Arabic. Every line is a [نص مؤقت] placeholder until M4.
// Seat ids are namespaced per memory (m04.*) because one provider carries every memory's script.
export const seats = {
  "m04.station.1": { flow: false, say: { id: "m04.station.1", text: "[نص مؤقت] فيلا أجيون، المحطة الأولى." } },
  "m04.station.2": { flow: false, say: { id: "m04.station.2", text: "[نص مؤقت] فيلا أجيون، المحطة التانية." } },
  "m04.station.3": { flow: false, say: { id: "m04.station.3", text: "[نص مؤقت] فيلا أجيون، المحطة التالتة." } },
  "m04.saved": { flow: false, say: { id: "m04.saved", text: "[نص مؤقت] الذكرى دي اتحفظت." } },
  "m04.lost": { flow: false, say: { id: "m04.lost", text: "[نص مؤقت] الذكرى دي ضاعت." } },
} satisfies Record<string, SeatEntry>;
