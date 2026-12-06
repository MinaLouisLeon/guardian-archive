"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useSidekick } from "@mihawk-solutions/sidekick-react";
import LazyPlaceholderScene from "@/components/scene/LazyPlaceholderScene";
import { memoryNode } from "@/engine/graph";
import { resultFor, shuffled } from "@/engine/rules";
import { useGameStore } from "@/engine/store";
import { useGame } from "@/engine/useGame";
import type { ChoiceId, MemoryId, MemoryResult } from "@/engine/types";
import { memories } from "../../content/registry";

type Props = {
  memoryId: MemoryId;
  /** Playable alone: ignores locks, never touches the saved game, shows the raw result. */
  solo?: boolean;
  /** Where the final button goes. */
  backHref?: string;
};

const pad = (id: number) => `m${String(id).padStart(2, "0")}`;

/**
 * The one template every memory uses. It reads memory.json and the graph, scrolls through the
 * stations, offers three shuffled cards and hands back a result. It knows no other memory.
 */
export default function MemoryPlayer({ memoryId, solo = false, backHref = "/archive" }: Props) {
  const def = memories[memoryId];
  const node = memoryNode(memoryId);
  const router = useRouter();
  const sidekick = useSidekick();
  const { game, ready } = useGame();
  const submit = useGameStore((s) => s.submit);

  const [index, setIndex] = useState(0);
  const [soloResult, setSoloResult] = useState<MemoryResult | null>(null);
  const [panel, setPanel] = useState<string | null>(null);

  const status = game.statuses[memoryId];
  const stored = game.choices[memoryId];
  // The phase comes from the store (not only local state), so a revisited memory never shows stale UI.
  const result: MemoryResult | null = solo
    ? soloResult
    : (status === "saved" || status === "lost") && stored
      ? resultFor(memoryId, stored)
      : null;

  const locked = !solo && ready && status === "locked";
  useEffect(() => {
    if (locked) router.replace("/archive");
  }, [locked, router]);

  // Window scroll → station. The page is `stations` screens tall; the scene stays fixed.
  useEffect(() => {
    const onScroll = () => {
      const max = def.stations.length - 1;
      setIndex(Math.min(max, Math.max(0, Math.round(window.scrollY / window.innerHeight))));
    };
    window.scrollTo(0, 0);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [def.stations.length]);

  // The guardian follows the camera: one line per station.
  const line = def.stations[index]?.line;
  useEffect(() => {
    if (line) sidekick.goTo(line);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `sidekick` changes with its own state
  }, [line]);

  const atEnd = index === def.stations.length - 1;
  const cards = useMemo(
    () => shuffled(def.choices, game.entries * 13 + memoryId),
    [def.choices, game.entries, memoryId],
  );

  function choose(choice: ChoiceId) {
    const r = resultFor(memoryId, choice);
    if (solo) setSoloResult(r);
    else submit(r);
    sidekick.goTo(r.trace ? `${pad(memoryId)}.trace` : `${pad(memoryId)}.${r.outcome}`);
  }

  function goToStation(i: number) {
    window.scrollTo({ top: i * window.innerHeight, behavior: "smooth" });
  }

  if (!solo && (!ready || locked)) return <main className="flex-1" aria-busy="true" />;

  const opens = result
    ? [...node.alwaysUnlocks, ...(node.choices[result.choice].unlocks ?? [])].filter((v, i, a) => a.indexOf(v) === i)
    : [];

  return (
    <main>
      <div className="fixed inset-0">
        <LazyPlaceholderScene
          stations={def.stations.length}
          index={index}
          kind={def.kind}
          hotspots={def.hotspots}
          onHotspot={(id) => setPanel(def.hotspots.find((h) => h.id === id)?.text ?? null)}
        />
      </div>

      <header className="fixed inset-x-0 top-0 z-10 flex items-center justify-between p-4">
        <h1 className="text-xl font-semibold">{def.title}</h1>
        <Link href={backHref} className="rounded border border-white/30 px-3 py-1 text-sm">
          {solo ? "رجوع للـ debug" : "الأرشيف"}
        </Link>
      </header>

      {/* Scroll track: one screen per station. */}
      <div style={{ height: `${def.stations.length * 100}vh` }} aria-hidden />

      <section className="fixed inset-x-0 bottom-0 z-10 flex flex-col items-center gap-3 bg-gradient-to-t from-black/90 to-transparent p-4 pt-16">
        {panel && (
          <p className="max-w-xl rounded bg-white/10 p-3 text-center" role="status">
            {panel}{" "}
            <button className="underline" onClick={() => setPanel(null)}>
              تمام
            </button>
          </p>
        )}

        <p className="max-w-xl text-center text-lg">{def.stations[index].caption}</p>

        {!atEnd && (
          <button className="rounded bg-white/15 px-5 py-2" onClick={() => goToStation(index + 1)}>
            كمّل
          </button>
        )}

        {atEnd && !result && (
          <div className="flex w-full max-w-xl flex-col gap-2" role="group" aria-label="اختار">
            {cards.map((c) => (
              <button
                key={c.id}
                className="rounded-lg border border-white/30 bg-white/10 px-4 py-4 text-lg active:bg-white/20"
                onClick={() => choose(c.id)}
              >
                {c.label}
              </button>
            ))}
          </div>
        )}

        {atEnd && result && (
          <div className="flex w-full max-w-xl flex-col items-center gap-3 text-center" role="status">
            <p className={result.outcome === "saved" ? "text-xl text-amber-300" : "text-xl text-zinc-400"}>
              {result.outcome === "saved" ? "الذكرى اتحفظت — ختم دهبي" : "الذكرى ضاعت — ثقب جديد في الحجر"}
            </p>
            {result.trace && <p className="text-sm text-amber-200">لقيت أثر {result.trace}</p>}
            {!solo && opens.some((id) => game.statuses[id] !== "locked") && (
              <p className="text-sm">مجلد جديد اتفتح: {opens.map((id) => memories[id].title).join("، ")}</p>
            )}
            {solo && (
              <>
                <p className="text-sm">يفتح: {opens.map((id) => memories[id].title).join("، ") || "—"}</p>
                <pre dir="ltr" className="rounded bg-black/60 p-2 text-xs">{JSON.stringify(result)}</pre>
                <button className="underline" onClick={() => setSoloResult(null)}>
                  جرّب تاني
                </button>
              </>
            )}
            <Link href={backHref} className="rounded bg-amber-300 px-5 py-2 text-black">
              {solo ? "رجوع للـ debug" : "رجوع للأرشيف"}
            </Link>
          </div>
        )}
      </section>
    </main>
  );
}
