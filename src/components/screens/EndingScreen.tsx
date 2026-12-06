"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSidekick } from "@mihawk-solutions/sidekick-react";
import { MEMORY_IDS } from "@/engine/graph";
import { computeEnding } from "@/engine/rules";
import { useGameStore } from "@/engine/store";
import { useGame } from "@/engine/useGame";
import type { EndingId } from "@/engine/types";
import { memories } from "../../../content/registry";

const NAMES: Record<EndingId, string> = {
  erased: "المدينة الممحوّة",
  holed: "الذاكرة المثقوبة",
  hesitant: "الحارس المتردد",
  lastFolder: "المجلد الأخير",
};

// M1 placeholder ending: computes the ending and shows the summary. The dome-roof scene is M5.
export default function EndingScreen() {
  const router = useRouter();
  const sidekick = useSidekick();
  const { game, ready } = useGame();
  const reset = useGameStore((s) => s.reset);

  useEffect(() => {
    if (ready && !game.departed) router.replace(game.started ? "/archive" : "/");
  }, [ready, game.departed, game.started, router]);

  const ending = ready && game.departed ? computeEnding(game) : null;
  const id = ending?.id;
  const secret = ending?.secret;
  useEffect(() => {
    if (id) sidekick.goTo(secret ? "ending.secret" : `ending.${id}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per arrival
  }, [id, secret]);

  if (!ending) return <main className="flex-1" aria-busy="true" />;

  return (
    <main className="flex flex-1 flex-col items-center gap-6 p-6 text-center">
      <h1 className="text-3xl font-semibold">{NAMES[ending.id]}</h1>
      <p className="text-xl">حفظت {ending.saved} من ١٢</p>
      <p className="text-sm">
        ثقوب: {ending.holes} · نباتات: {ending.plants}
      </p>
      <ul className="grid w-full max-w-2xl grid-cols-2 gap-2 sm:grid-cols-3">
        {MEMORY_IDS.map((m) => (
          <li
            key={m}
            className={`rounded border p-2 text-sm ${
              game.statuses[m] === "saved" ? "border-amber-400 bg-amber-400/20" : "border-dashed border-zinc-500 opacity-60"
            }`}
          >
            {memories[m].title} {game.statuses[m] === "saved" ? "✦" : "○"}
          </li>
        ))}
      </ul>
      <button
        className="rounded bg-amber-300 px-6 py-3 text-black"
        onClick={() => {
          reset();
          router.push("/");
        }}
      >
        رحلة جديدة
      </button>
    </main>
  );
}
