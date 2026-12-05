"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSidekick } from "@mihawk-solutions/sidekick-react";
import LazyDomeScene from "@/components/scene/LazyDomeScene";
import { useGame } from "@/engine/useGame";

const SCREENS = 3;

// The dome from above, down into the museum room. Pressing the glowing relic opens the secret door.
export default function DomeScreen() {
  const router = useRouter();
  const sidekick = useSidekick();
  const { game, ready } = useGame();
  const [progress, setProgress] = useState(0);
  const [cracked, setCracked] = useState(false);

  useEffect(() => {
    if (ready && !game.started) router.replace("/");
  }, [ready, game.started, router]);

  // Window scroll → camera progress (the track is SCREENS screens tall).
  useEffect(() => {
    const onScroll = () => {
      const max = (SCREENS - 1) * window.innerHeight;
      setProgress(max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0);
    };
    window.scrollTo(0, 0);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // The guardian narrates the stages of the descent.
  const stage = cracked ? "intro.door" : progress < 0.45 ? "intro.dome" : "intro.museum";
  useEffect(() => {
    if (ready && game.started) sidekick.goTo(stage);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `sidekick` changes with its own state
  }, [stage, ready]);

  if (!ready || !game.started) return <main className="flex-1 bg-black" aria-busy="true" />;

  const inRoom = progress > 0.8;

  return (
    <main>
      <div className="fixed inset-0">
        <LazyDomeScene progress={progress} cracked={cracked} onRelic={() => setCracked(true)} />
      </div>
      <div style={{ height: `${SCREENS * 100}vh` }} aria-hidden />

      <section className="fixed inset-x-0 bottom-0 z-10 flex flex-col items-center gap-3 bg-gradient-to-t from-black/90 to-transparent p-4 pt-16 text-center">
        {!inRoom && <p className="text-lg">انزل بالـ scroll ↓</p>}
        {inRoom && !cracked && (
          <>
            <p className="text-lg">اضغط على الأثر اللي بيلمع.</p>
            {/* Keyboard and touch fallback for the glowing relic. */}
            <button className="rounded border border-white/40 px-4 py-2" onClick={() => setCracked(true)}>
              المس الأثر
            </button>
          </>
        )}
        {cracked && (
          <>
            <p className="text-lg text-amber-200">ظهر شق في الحيطة…</p>
            <Link href="/meet" className="rounded bg-amber-300 px-8 py-3 text-lg text-black">
              ادخل الغرفة السرية
            </Link>
          </>
        )}
      </section>
    </main>
  );
}
