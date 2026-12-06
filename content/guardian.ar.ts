import type { SeatEntry } from "@mihawk-solutions/sidekick-react";

const TEMP = "[نص مؤقت]";

// The guardian's lines outside any single memory: archive, unlocks, endings. Placeholders until M2/M5.
// Everything is `flow: false`: the app plays a seat with goTo(), and the guardian flies to the
// <SidekickAnchor> of the same id when the page has one (otherwise it stays at its perch). On the dome
// page the stations change with the scroll, so the guardian travels as the visitor scrolls. The
// `if.custom` names are defined in src/engine/conditions.ts.
export const guardianSeats = {
  // Intro (M2): dome → relic → secret door → meeting → city window.
  // The dome page, one seat per camera station, in scroll order (DomeScreen's DOME_SEATS). Final text
  // for the client demo, in the guardian's voice (docs/03: Alexandrian colloquial, short, mysterious,
  // spoken to the visitor). Facts only from docs/03 (Collège Saint Marc). Years are written as they are
  // said («سنة تمانية وعشرين»), so the voice reads them the way the bubble shows them.
  // Not played for now (the dome page starts at dome.descent); kept with its recording for later use.
  "intro.dome": {
    flow: false,
    say: { id: "intro.dome", text: "الليل نزل على الشاطبي… والمدينة نامت. بس أنا لسه صاحي. انزل معايا، بالراحة." },
  },
  "dome.descent": {
    flow: false,
    say: {
      id: "dome.descent",
      text: "دي كلية سان مارك. الملك فؤاد فتحها سنة تمانية وعشرين، وكانت ساعتها أكبر مدرسة في الشرق الأوسط.",
    },
  },
  "dome.window": {
    flow: false,
    say: { id: "dome.window", text: "الناس فاكرة القبة دي كنيسة المدرسة وبس… بص من الشباك. فيه حاجات محدش شافها." },
  },
  "dome.enter": {
    flow: false,
    say: {
      id: "dome.enter",
      text: "تعالى ندخل القبة. من برّه الناس شايفاها كنيسة… بس من جوّه، فيها حكاية تانية خالص.",
    },
  },
  "intro.museum": {
    flow: false,
    say: {
      id: "intro.museum",
      text: "الآثار دي طلعت من الأرض وهما بيبنوا المدرسة. المقابر جنبنا على طول… والأرض هنا ما بتنساش.",
    },
  },
  "dome.relic": {
    flow: false,
    watch: "[data-relic-hint]",
    say: { id: "dome.relic", text: "واحد بس فيهم بيلمع. اللي بيلمع… مستني حد يلمسه." },
  },
  // After the relic is pressed: the room shakes, the lights flicker, the crack lights up.
  "dome.search": {
    flow: false,
    say: {
      id: "dome.search",
      text: "حسّيت؟ القبة صحيت. فيه باب مستخبي في الأوضة دي… دوّر عليه. بص على الحيطة اللي بتنوّر.",
    },
  },
  "intro.door": {
    flow: false,
    say: { id: "intro.door", text: "شفت؟ الحاجات اللي بتلمع بتكشف حاجات. ورا الحيطة دي فيه أوضة… محدش يعرف إنها موجودة." },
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
