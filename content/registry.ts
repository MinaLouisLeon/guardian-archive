import type { SeatEntry } from "@mihawk-solutions/sidekick-react";
import { defineScript } from "@mihawk-solutions/sidekick-react";
import type { MemoryId } from "../src/engine/types";
import type { MemoryDef } from "../src/memories/types";
import { guardianSeats } from "./guardian.ar";
import m01 from "./memories/01-shatby/memory.json";
import { seats as s01 } from "./memories/01-shatby/script.ar";
import m02 from "./memories/02-bayram-theatre/memory.json";
import { seats as s02 } from "./memories/02-bayram-theatre/script.ar";
import m03 from "./memories/03-mahmoudiya/memory.json";
import { seats as s03 } from "./memories/03-mahmoudiya/script.ar";
import m04 from "./memories/04-villa-ajion/memory.json";
import { seats as s04 } from "./memories/04-villa-ajion/script.ar";
import m05 from "./memories/05-stock-exchange/memory.json";
import { seats as s05 } from "./memories/05-stock-exchange/script.ar";
import m06 from "./memories/06-sunken-harbour/memory.json";
import { seats as s06 } from "./memories/06-sunken-harbour/script.ar";
import m07 from "./memories/07-bayram/memory.json";
import { seats as s07 } from "./memories/07-bayram/script.ar";
import m08 from "./memories/08-sayed-darwish/memory.json";
import { seats as s08 } from "./memories/08-sayed-darwish/script.ar";
import m09 from "./memories/09-cavafy/memory.json";
import { seats as s09 } from "./memories/09-cavafy/script.ar";
import m10 from "./memories/10-amm-saber/memory.json";
import { seats as s10 } from "./memories/10-amm-saber/script.ar";
import m11 from "./memories/11-city-of-all/memory.json";
import { seats as s11 } from "./memories/11-city-of-all/script.ar";
import m12 from "./memories/12-corniche-tram/memory.json";
import { seats as s12 } from "./memories/12-corniche-tram/script.ar";

/** Every memory's definition, by id. The only place that knows all twelve folders. */
export const memories = {
  1: m01, 2: m02, 3: m03, 4: m04, 5: m05, 6: m06,
  7: m07, 8: m08, 9: m09, 10: m10, 11: m11, 12: m12,
} as unknown as Record<MemoryId, MemoryDef>;

/** One provider lives in the root layout, so every script is merged here. */
export const memorySeats: Record<string, SeatEntry> = {
  ...s01, ...s02, ...s03, ...s04, ...s05, ...s06, ...s07, ...s08, ...s09, ...s10, ...s11, ...s12,
};

export const script = defineScript({
  locale: "ar",
  character: { name: "الحارس" },
  seats: { ...guardianSeats, ...memorySeats },
});
