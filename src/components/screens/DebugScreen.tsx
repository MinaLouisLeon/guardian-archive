"use client";

import Link from "next/link";
import { MEMORY_IDS } from "@/engine/graph";
import { computeEnding, createInitialState, onResult, resultFor } from "@/engine/rules";
import { useGameStore } from "@/engine/store";
import { useGame } from "@/engine/useGame";
import type { ChoiceId, GameState, MemoryId } from "@/engine/types";
import { memories } from "../../../content/registry";

type Pick = [MemoryId, ChoiceId];

function played(picks: Pick[]): GameState {
  const s = picks.reduce((st, [id, c]) => onResult(st, resultFor(id, c)), createInitialState());
  return { ...s, started: true };
}

const PRESETS: { label: string; picks: Pick[] }[] = [
  { label: "٦ زيارات (زر الرحيل)", picks: [[1, "a"], [2, "a"], [3, "a"], [12, "a"], [7, "a"], [10, "a"]] },
  { label: "٣ آثار", picks: [[1, "c"], [2, "b"], [7, "b"]] },
  { label: "٤ آثار (السر)", picks: [[1, "c"], [2, "b"], [7, "b"], [8, "b"]] },
  {
    label: "١١ زيارة (باقي البورصة)",
    picks: [[1, "a"], [2, "a"], [3, "b"], [12, "a"], [6, "a"], [7, "a"], [8, "a"], [11, "a"], [10, "a"], [9, "a"], [4, "a"]],
  },
];

// Developer tool: shows the whole state, plays any memory alone, resets, jumps to states.
export default function DebugScreen() {
  const { game, ready } = useGame();
  const reset = useGameStore((s) => s.reset);
  const devUnlock = useGameStore((s) => s.devUnlock);
  const devSetGame = useGameStore((s) => s.devSetGame);

  if (!ready) return <main className="flex-1" aria-busy="true" />;

  return (
    <main className="flex flex-col gap-5 p-4">
      <h1 className="text-2xl font-semibold">Debug</h1>
      <nav className="flex gap-4 underline">
        <Link href="/">البداية</Link>
        <Link href="/archive">الأرشيف</Link>
        <Link href="/ending">النهاية</Link>
      </nav>

      <section className="flex flex-wrap gap-2">
        <button className="rounded border border-red-400 px-3 py-1" onClick={reset}>
          صفّر الحالة
        </button>
        <button
          className="rounded border px-3 py-1"
          onClick={() => MEMORY_IDS.forEach((id) => devUnlock(id))}
        >
          افتح كل المجلدات
        </button>
        {PRESETS.map((p) => (
          <button key={p.label} className="rounded border px-3 py-1" onClick={() => devSetGame(played(p.picks))}>
            {p.label}
          </button>
        ))}
      </section>

      <section>
        <h2 className="mb-2 font-semibold">الذكريات (تتلعب لوحدها، من غير ما تغيّر الحالة)</h2>
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3">
          {MEMORY_IDS.map((id) => (
            <li key={id} className="flex items-center justify-between rounded border border-white/20 p-2">
              <span>
                {id}. {memories[id].title} <small data-status={game.statuses[id]}>({game.statuses[id]})</small>
              </span>
              <Link className="underline" href={`/debug/memory/${id}`}>
                العب
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section dir="ltr" className="text-sm">
        <h2 className="mb-2 font-semibold">State</h2>
        <pre className="overflow-auto rounded bg-black/60 p-3">{JSON.stringify(game, null, 2)}</pre>
        <h2 className="my-2 font-semibold">Ending if the guardian left now</h2>
        <pre className="overflow-auto rounded bg-black/60 p-3">{JSON.stringify(computeEnding(game), null, 2)}</pre>
      </section>
    </main>
  );
}
