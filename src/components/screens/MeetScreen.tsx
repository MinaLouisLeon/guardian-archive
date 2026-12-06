"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSidekick } from "@mihawk-solutions/sidekick-react";
import { useGame } from "@/engine/useGame";

const STEPS = ["meet.1", "meet.2", "meet.3"] as const;

// The secret room: the guardian introduces himself and points at the shelves with missing folders.
export default function MeetScreen() {
  const router = useRouter();
  const sidekick = useSidekick();
  const { game, ready } = useGame();
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (ready && !game.started) router.replace("/");
  }, [ready, game.started, router]);

  useEffect(() => {
    if (ready && game.started) sidekick.goTo(STEPS[step]);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `sidekick` changes with its own state
  }, [step, ready]);

  if (!ready || !game.started) return <main className="flex-1 bg-black" aria-busy="true" />;

  const last = step === STEPS.length - 1;

  return (
    <main className="flex flex-1 flex-col items-center justify-between gap-8 bg-[#0a0805] p-6">
      {/* Placeholder shelves: from the second line on, some folders are missing. */}
      <ul aria-hidden className="grid w-full max-w-3xl grid-cols-6 gap-2 pt-16">
        {Array.from({ length: 12 }, (_, i) => (
          <li
            key={i}
            className={`h-16 rounded border ${
              step >= 1 && i % 3 === 2 ? "border-dashed border-zinc-700 opacity-30" : "border-amber-900 bg-amber-900/30"
            }`}
          />
        ))}
      </ul>

      <button
        className="rounded bg-amber-300 px-10 py-3 text-lg text-black"
        onClick={() => (last ? router.push("/city") : setStep(step + 1))}
      >
        {last ? "شوف المدينة" : "كمّل"}
      </button>
    </main>
  );
}
