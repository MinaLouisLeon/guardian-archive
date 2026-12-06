"use client";

import { useRouter } from "next/navigation";
import { useSidekick } from "@mihawk-solutions/sidekick-react";
import { useGameStore } from "@/engine/store";
import { useGame } from "@/engine/useGame";
import { useTypewriter } from "./useTypewriter";
import { DEMO } from "@/demo";

const SENTENCE = "في المدينة دي، فيه حد فاكر كل حاجة.";

// Black screen, one sentence typed letter by letter, «ادخل». The button also matters because browsers
// block audio until the first click, so it is where the sound is turned on. (The wave sound itself is M7.)
export default function StartScreen() {
  const router = useRouter();
  const sidekick = useSidekick();
  const { game, ready } = useGame();
  const start = useGameStore((s) => s.start);
  const reset = useGameStore((s) => s.reset);
  const { shown, done } = useTypewriter(SENTENCE);

  if (!ready) return <main className="flex-1 bg-black" aria-busy="true" />;

  // In the client demo the archive is hidden, so there is nothing to continue: always a fresh start.
  const inProgress = !DEMO && game.started && game.visitOrder.length > 0;

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-8 bg-black p-8 text-center">
      {/* Full text for screen readers; the visible copy types itself. */}
      <h1 className="sr-only">{SENTENCE}</h1>
      <p aria-hidden className="min-h-[2lh] max-w-xl text-2xl leading-relaxed sm:text-3xl">
        {shown}
      </p>

      <div className={`flex flex-col items-center gap-3 transition-opacity duration-700 ${done ? "opacity-100" : "opacity-0"}`}>
        {inProgress ? (
          <div className="flex gap-3">
            <button className="rounded bg-amber-300 px-8 py-3 text-lg text-black" onClick={() => router.push("/archive")}>
              كمّل
            </button>
            <button className="rounded border border-white/30 px-6 py-3" onClick={reset}>
              رحلة جديدة
            </button>
          </div>
        ) : (
          <button
            className="rounded bg-amber-300 px-10 py-3 text-lg text-black"
            disabled={!done}
            onClick={() => {
              start();
              sidekick.setVoice(true); // a click: also unlocks audio
              router.push("/dome");
            }}
          >
            ادخل
          </button>
        )}
        <p className="text-sm text-zinc-400">التجربة أحسن بالصوت</p>
      </div>
    </main>
  );
}
