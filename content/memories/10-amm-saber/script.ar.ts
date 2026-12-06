import type { SeatEntry } from "@mihawk-solutions/sidekick-react";

// Guardian lines for memory 10, Egyptian Arabic. Every line is a [نص مؤقت] placeholder until M4.
// Seat ids are namespaced per memory (m10.*) because one provider carries every memory's script.
export const seats = {
  "m10.station.1": { flow: false, say: { id: "m10.station.1", text: "[نص مؤقت] عم صابر بائع الكتب، المحطة الأولى." } },
  "m10.station.2": { flow: false, say: { id: "m10.station.2", text: "[نص مؤقت] عم صابر بائع الكتب، المحطة التانية." } },
  "m10.station.3": { flow: false, say: { id: "m10.station.3", text: "[نص مؤقت] عم صابر بائع الكتب، المحطة التالتة." } },
  "m10.saved": { flow: false, say: { id: "m10.saved", text: "[نص مؤقت] الذكرى دي اتحفظت." } },
  "m10.lost": { flow: false, say: { id: "m10.lost", text: "[نص مؤقت] الذكرى دي ضاعت." } },
} satisfies Record<string, SeatEntry>;
