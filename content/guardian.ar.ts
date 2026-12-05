import type { SeatEntry } from "@mihawk-solutions/sidekick-react";

const TEMP = "[نص مؤقت]";

// The guardian's lines outside any single memory: archive, unlocks, endings. Placeholders until M2/M5.
// Everything is `flow: false`: the app plays a seat with goTo(). The `if.custom` names are defined in
// src/engine/conditions.ts and read the live game state.
export const guardianSeats = {
  // Intro (M2): dome → relic → secret door → meeting → city window.
  "intro.dome": {
    flow: false,
    say: { id: "intro.dome", text: `${TEMP} الليل نزل على الشاطبي، والقبة ساكتة.` },
  },
  "intro.museum": {
    flow: false,
    say: { id: "intro.museum", text: `${TEMP} آثار لقوها وهما بيبنوا المدرسة. واحد منهم بيلمع.` },
  },
  "intro.door": {
    flow: false,
    say: { id: "intro.door", text: `${TEMP} الحاجات اللي بتلمع بتكشف حاجات.` },
  },
  "meet.1": {
    flow: false,
    say: { id: "meet.1", text: `${TEMP} أنا اللي فاكر. محدش شافني بقاله زمان.` },
  },
  "meet.2": {
    flow: false,
    say: { id: "meet.2", text: `${TEMP} شايف الرفوف دي؟ المجلدات بتقل.` },
  },
  "meet.3": {
    flow: false,
    say: { id: "meet.3", text: `${TEMP} تعالى أوريك المدينة من فوق.` },
  },
  "city.first": {
    flow: false,
    say: { id: "city.first", text: `${TEMP} أقرب نقطة ليا: مقابر الشاطبي.` },
  },
  "city.return": {
    flow: false,
    say: { id: "city.return", text: `${TEMP} اللي زرته منوّر. اختار تروح فين.` },
  },
  "archive.counter": {
    flow: false,
    say: { id: "archive.counter", text: `${TEMP} ده حجر من مقبرة الشاطبي. الثقوب اللي ضاعت، والنبات اللي البحر قرّب.` },
  },
  "archive.return": {
    flow: false,
    order: "first-match",
    say: [
      { id: "archive.return.lost", text: `${TEMP} ثقب تاني…`, if: { custom: "lastLost" } },
      { id: "archive.return.saved", text: `${TEMP} المجلد ده هيفضل.`, if: { custom: "lastSaved" } },
      { id: "archive.return.first", text: `${TEMP} اختار مجلد.` },
    ],
  },
  "archive.locked": {
    flow: false,
    say: { id: "archive.locked", text: `${TEMP} المجلد ده لسه ما اتفتحش.` },
  },
  "archive.depart": {
    flow: false,
    say: { id: "archive.depart", text: `${TEMP} لو عايز، أنا جاهز أرحل.` },
  },
  "archive.secret": {
    flow: false,
    say: { id: "archive.secret", text: `${TEMP} الخشبة تخفي أكتر مما تعرض.` },
  },
  "memory.unlock": {
    flow: false,
    say: { id: "memory.unlock", text: `${TEMP} مجلد جديد اتفتح.` },
  },
  "ending.erased": {
    flow: false,
    say: { id: "ending.erased", text: `${TEMP} الحارس يرحل صامتًا.` },
  },
  "ending.holed": {
    flow: false,
    say: { id: "ending.holed", text: `${TEMP} البشر هم الخطر الحقيقي اللي بيهدد المدينة.` },
  },
  "ending.hesitant": {
    flow: false,
    say: { id: "ending.hesitant", text: `${TEMP} الحارس يتردد قبل الرحيل ويشكرك.` },
  },
  "ending.lastFolder": {
    flow: false,
    say: { id: "ending.lastFolder", text: `${TEMP} ده مجلد فاضي، اكتب فيه ذكراك.` },
  },
  "ending.secret": {
    flow: false,
    say: { id: "ending.secret", text: `${TEMP} فيه حارس كان قبلي.` },
  },
} satisfies Record<string, SeatEntry>;
