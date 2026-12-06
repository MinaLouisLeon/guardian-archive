"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSidekick } from "@mihawk-solutions/sidekick-react";
import { MEMORY_IDS } from "@/engine/graph";
import { useGameStore } from "@/engine/store";
import { useGame } from "@/engine/useGame";
import type { MemoryId, MemoryStatus } from "@/engine/types";
import { memories } from "../../../content/registry";

// SCHEMATIC positions (% of the map), not real geography. The real night map of Alexandria is a Blender scene.
const POS: Record<MemoryId, [number, number]> = {
  1: [62, 55], 2: [58, 48], 3: [40, 62], 4: [34, 50], 5: [20, 30], 6: [10, 20],
  7: [45, 34], 8: [50, 22], 9: [66, 28], 10: [30, 40], 11: [76, 40], 12: [76, 14],
};

const DOT: Record<MemoryStatus, string> = {
  locked: "hidden",
  open: "bg-amber-200/60 animate-pulse ring-4 ring-amber-200/30",
  saved: "bg-amber-300 shadow-[0_0_16px_6px] shadow-amber-300/60",
  lost: "bg-zinc-600",
};
const pad = (id: number) => `m${String(id).padStart(2, "0")}`;

// The city at night from the dome. Visited memories glow; open ones pulse and can be entered.
// First arrival: only Shatby is open.
export default function CityScreen() {
  const router = useRouter();
  const sidekick = useSidekick();
  const { game, ready } = useGame();
  const enter = useGameStore((s) => s.enter);

  useEffect(() => {
    if (ready && !game.started) router.replace("/");
  }, [ready, game.started, router]);

  const first = ready && game.visitOrder.length === 0;
  useEffect(() => {
    if (ready && game.started) sidekick.goTo(first ? "city.first" : "city.return");
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per arrival
  }, [ready, first]);

  if (!ready || !game.started) return <main className="flex-1 bg-black" aria-busy="true" />;

  function open(id: MemoryId) {
    const status = game.statuses[id];
    if (status === "lost") return sidekick.goTo(`${pad(id)}.lost`);
    if (status === "locked") return;
    enter();
    router.push(`/memory/${id}`);
  }

  return (
    <main className="relative flex flex-1 flex-col bg-[#05070d]">
      <header className="flex items-center justify-between p-4">
        <h1 className="text-xl font-semibold">المدينة من فوق</h1>
        {!first && (
          <Link href="/archive" className="rounded border border-white/30 px-3 py-1 text-sm">
            الأرشيف
          </Link>
        )}
      </header>

      {/* Sea along the top-left, city below; both are placeholders. */}
      <div className="relative mx-4 mb-4 min-h-[60dvh] flex-1 overflow-hidden rounded-lg border border-white/10 bg-gradient-to-br from-[#0a1830] via-[#0b0f18] to-[#090b10]">
        {MEMORY_IDS.map((id) => {
          const status = game.statuses[id];
          if (status === "locked") return null;
          const [x, y] = POS[id];
          return (
            <button
              key={id}
              onClick={() => open(id)}
              aria-label={`${memories[id].title} (${status})`}
              className="group absolute flex size-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center"
              style={{ left: `${x}%`, top: `${y}%` }}
            >
              <span className={`block size-4 rounded-full ${DOT[status]}`} />
              <span className="pointer-events-none absolute top-full mt-1 whitespace-nowrap text-xs text-zinc-300">
                {memories[id].title}
              </span>
            </button>
          );
        })}
      </div>
    </main>
  );
}
