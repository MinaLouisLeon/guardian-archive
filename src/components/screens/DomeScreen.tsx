"use client";

import { useEffect, useState } from "react";
import type { CSSProperties } from "react";
import { useRouter } from "next/navigation";
import { useSidekick } from "@mihawk-solutions/sidekick-react";
import GuardianSpot from "@/components/guardian/GuardianSpot";
import LazyDomeScene from "@/components/scene/LazyDomeScene";
import { DOME_PATH, cutFade, inRoom } from "@/components/scene/domePath";
import { useGameStore } from "@/engine/store";
import { useGame } from "@/engine/useGame";
import { DEMO } from "@/demo";

// One screen of scroll per camera move.
const SCREENS = DOME_PATH.length;
const DOOR_MS = 1400;

// Where the guardian stands for each camera station in DOME_PATH (one screen of scroll each): high in
// the night sky, beside the dome, at the front window, inside the museum room, by the relic. Fixed
// spots on the screen, like the 3D picture they sit on; the guardian flies to the next one when the
// scroll reaches the next station. Physical left/right: the picture does not mirror in RTL.
const DOME_SEATS: { id: string; at: CSSProperties }[] = [
  { id: "intro.dome", at: { right: "7%", top: "13%" } },
  { id: "dome.descent", at: { left: "9%", top: "24%" } },
  { id: "dome.window", at: { right: "15%", top: "30%" } },
  { id: "intro.museum", at: { left: "13%", top: "20%" } },
  { id: "dome.relic", at: { right: "25%", top: "26%" } },
];

export default function DomeScreen() {
  const router = useRouter();
  const sidekick = useSidekick();
  const { game, ready } = useGame();
  const resetGame = useGameStore((s) => s.reset);
  const [progress, setProgress] = useState(0);
  const [cracked, setCracked] = useState(false);
  const [opening, setOpening] = useState(false);
  const [calm, setCalm] = useState(false);
  const [ended, setEnded] = useState(false); // the client demo ends here, after the door

  useEffect(() => {
    if (ready && !game.started) router.replace("/");
  }, [ready, game.started, router]);

  // Window scroll → camera progress; reduced-motion preference read on the client only.
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onScroll = () => {
      const max = (SCREENS - 1) * window.innerHeight;
      setProgress(max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0);
    };
    const onMotion = () => setCalm(media.matches);
    window.scrollTo(0, 0);
    onScroll();
    onMotion();
    window.addEventListener("scroll", onScroll, { passive: true });
    media.addEventListener("change", onMotion);
    return () => {
      window.removeEventListener("scroll", onScroll);
      media.removeEventListener("change", onMotion);
    };
  }, []);

  const room = inRoom(progress);
  // The station the scroll is at; once the crack opens, the door.
  const station = Math.round(progress * (DOME_SEATS.length - 1));
  const seat = cracked ? "intro.door" : DOME_SEATS[station].id;
  useEffect(() => {
    if (ready && game.started) sidekick.goTo(seat);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `sidekick` changes with its own state
  }, [seat, ready]);

  // Going through: the door swings, then the meeting with the guardian (in the client demo: the end card).
  useEffect(() => {
    if (!opening) return;
    const id = window.setTimeout(() => (DEMO ? setEnded(true) : router.push("/meet")), calm ? 200 : DOOR_MS);
    return () => window.clearTimeout(id);
  }, [opening, calm, router]);

  if (!ready || !game.started) return <main className="flex-1 bg-black" aria-busy="true" />;

  return (
    <main>
      <div className="fixed inset-0 bg-[#05070d]">
        <LazyDomeScene
          progress={progress}
          relicActive={room}
          cracked={cracked}
          opening={opening}
          calm={calm}
          onRelic={() => setCracked(true)}
          onDoor={() => setOpening(true)}
        />
      </div>
      {/* Hides the cut from the main door down into the museum room. */}
      <div aria-hidden className="pointer-events-none fixed inset-0 bg-black" style={{ opacity: cutFade(progress) }} />
      <div style={{ height: `${SCREENS * 100}vh` }} aria-hidden />
      {/* The current spot is also the guardian's perch (its idle resting place): after a line it stays
          there instead of going back to the corner. */}
      {DOME_SEATS.map((s, i) => (
        <GuardianSpot
          key={s.id}
          seats={!cracked && i === station ? [s.id, "perch"] : [s.id]}
          className="fixed"
          style={s.at}
        />
      ))}

      <section className="fixed inset-x-0 bottom-0 z-10 flex flex-col items-center gap-3 bg-gradient-to-t from-black/90 to-transparent p-4 pt-16 text-center">
        {!room && <p className="text-lg">انزل بالـ scroll ↓</p>}
        {room && !cracked && (
          <>
            <p className="text-lg" data-relic-hint>
              اضغط على الأثر اللي بيلمع.
            </p>
            {/* Keyboard and touch fallback for the glowing relic. */}
            <button className="rounded border border-white/40 px-4 py-2" onClick={() => setCracked(true)}>
              المس الأثر
            </button>
          </>
        )}
        {cracked && (
          <>
            <p className="text-lg text-amber-200">ظهر شق في الحيطة…</p>
            {/* The guardian stands beside the door button while it says its line. */}
            <div className="relative h-0 w-full">
              <GuardianSpot seats={["intro.door", "perch"]} className="absolute bottom-0 start-[55%] max-sm:start-[60%]" />
            </div>
            <button
              className="rounded bg-amber-300 px-8 py-3 text-lg text-black disabled:opacity-60"
              disabled={opening}
              onClick={() => setOpening(true)}
            >
              ادخل الغرفة السرية
            </button>
          </>
        )}
      </section>

      {ended && (
        <div className="fade-in fixed inset-0 z-20 flex flex-col items-center justify-center gap-6 bg-black/85 p-8 text-center">
          <p className="text-3xl">يتبع…</p>
          <p className="max-w-md text-lg text-zinc-300">الغرفة السرية مستنياك في الجزء الجاي.</p>
          {/* Starting again clears the saved progress (the stored game state), so the next visitor, or the
              same one, gets the whole experience from the beginning. */}
          <button
            className="rounded border border-white/40 px-6 py-3"
            onClick={() => {
              resetGame();
              router.push("/");
            }}
          >
            ابدأ من الأول
          </button>
        </div>
      )}
    </main>
  );
}
