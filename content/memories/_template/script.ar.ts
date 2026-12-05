import type { SeatEntry } from "@mihawk-solutions/sidekick-react";

// Guardian lines for memory 00, Egyptian Arabic. Every line is a [نص مؤقت] placeholder until M4.
// Seat ids are namespaced per memory (m00.*) because one provider carries every memory's script.
export const seats = {
  "m00.station.1": { flow: false, say: { id: "m00.station.1", text: "[نص مؤقت] عنوان الذكرى، المحطة الأولى." } },
  "m00.station.2": { flow: false, say: { id: "m00.station.2", text: "[نص مؤقت] عنوان الذكرى، المحطة التانية." } },
  "m00.station.3": { flow: false, say: { id: "m00.station.3", text: "[نص مؤقت] عنوان الذكرى، المحطة التالتة." } },
  "m00.saved": { flow: false, say: { id: "m00.saved", text: "[نص مؤقت] الذكرى دي اتحفظت." } },
  "m00.lost": { flow: false, say: { id: "m00.lost", text: "[نص مؤقت] الذكرى دي ضاعت." } },
} satisfies Record<string, SeatEntry>;
