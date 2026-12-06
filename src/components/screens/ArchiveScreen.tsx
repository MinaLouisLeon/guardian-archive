"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSidekick } from "@mihawk-solutions/sidekick-react";
import Folder from "@/components/archive/Folder";
import Gravestone from "@/components/archive/Gravestone";
import TraceSlots from "@/components/archive/TraceSlots";
import { canDepart, holes, isSecretRevealed, plants, shouldAutoDepart } from "@/engine/rules";
import { useGameStore } from "@/engine/store";
import { useGame } from "@/engine/useGame";
import type { MemoryId } from "@/engine/types";
import { memories } from "../../../content/registry";

const pad = (id: number) => `m${String(id).padStart(2, "0")}`;
const SHELVES: MemoryId[][] = [
  [1, 2, 3, 4],
  [5, 6, 7, 8],
  [9, 10, 11, 12],
];

// The hub: three shelves of twelve folders, the gravestone counter, the four trace slots,
// a link to the city window, and the guardian beside the shelves (the Sidekick avatar).
export default function ArchiveScreen() {
  const router = useRouter();
  const sidekick = useSidekick();
  const { game, ready } = useGame();
  const enter = useGameStore((s) => s.enter);
  const depart = useGameStore((s) => s.depart);
  const [confirming, setConfirming] = useState(false);

  const auto = ready && shouldAutoDepart(game);
  useEffect(() => {
    if (!ready) return;
    if (!game.started) router.replace("/");
    else if (auto) {
      depart();
      router.replace("/ending");
    } else if (game.departed) router.replace("/ending");
  }, [ready, game.started, game.departed, auto, depart, router]);

  useEffect(() => {
    if (ready && game.started) sidekick.goTo("archive.return");
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per arrival
  }, [ready]);

  if (!ready || !game.started) return <main className="flex-1" aria-busy="true" />;

  const secret = isSecretRevealed(game);

  function open(id: MemoryId) {
    const status = game.statuses[id];
    if (status === "locked") return sidekick.goTo("archive.locked");
    if (status === "lost") return sidekick.goTo(`${pad(id)}.lost`);
    enter();
    router.push(`/memory/${id}`);
  }

  return (
    <main className="flex flex-1 flex-col gap-6 bg-[#0c0906] p-4 pb-28">
      {/* ps-28 keeps the title clear of the guardian's avatar, which floats at the top corner. */}
      <header className="flex flex-wrap items-start justify-between gap-4 ps-28">
        <div className="flex flex-col gap-3">
          <h1 className="text-2xl font-semibold">الأرشيف</h1>
          <TraceSlots found={game.traces} />
          <Link href="/city" className="w-fit rounded border border-white/30 px-3 py-1 text-sm">
            نافذة المدينة
          </Link>
        </div>
        <div className="flex flex-col items-center gap-1 text-xs text-zinc-300">
          <Gravestone holes={holes(game)} plants={plants(game)} onOpen={() => sidekick.goTo("archive.counter")} />
          <span aria-hidden>
            ثقوب {holes(game)} · نباتات {plants(game)}
          </span>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-3xl flex-col gap-5">
        {SHELVES.map((row, i) => (
          <ul key={i} className="grid grid-cols-4 gap-2 border-b-8 border-[#3a2a1a] pb-0">
            {row.map((id) => (
              <li key={id}>
                <Folder
                  title={memories[id].title}
                  status={game.statuses[id]}
                  cracked={id === 2 && secret}
                  onClick={() => open(id)}
                />
              </li>
            ))}
          </ul>
        ))}
      </div>

      {canDepart(game) && (
        <div className="mx-auto flex w-full max-w-3xl flex-col items-start gap-2">
          {!confirming ? (
            <button
              className="rounded border border-white/40 px-4 py-2"
              onClick={() => {
                setConfirming(true);
                sidekick.goTo("archive.depart");
              }}
            >
              الحارس يستعد للرحيل
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <span>الذكريات اللي ما اتزارتش هتتحسب ضايعة. متأكد؟</span>
              <button
                className="rounded bg-amber-300 px-4 py-2 text-black"
                onClick={() => {
                  depart();
                  router.push("/ending");
                }}
              >
                أيوه، يرحل
              </button>
              <button className="underline" onClick={() => setConfirming(false)}>
                لا، نكمّل
              </button>
            </div>
          )}
        </div>
      )}
    </main>
  );
}
