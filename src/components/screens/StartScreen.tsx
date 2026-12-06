"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSidekick } from "@mihawk-solutions/sidekick-react";
import { useGameStore } from "@/engine/store";
import { useGame } from "@/engine/useGame";
import { useTypewriter } from "./useTypewriter";
import { requestFullscreenOnTouch, usePortraitPhone } from "./usePortraitPhone";
import RotatePhoneIcon from "./RotatePhoneIcon";
import { DEMO } from "@/demo";
import { preloadVoice, VOICE_WAIT_MS } from "@/components/guardian/voice";

const SENTENCE = "في المدينة دي، فيه حد فاكر كل حاجة.";

// Black screen, one sentence typed letter by letter, «ادخل». The button also matters because browsers
// block audio until the first click, so it is where the sound is turned on. (The wave sound itself is M7.)
// The guardian's recordings download while the sentence types; «ادخل» waits for them (at most
// VOICE_WAIT_MS), so the first line is heard as soon as the dome opens.
// On a phone held upright, a hint asks the visitor to turn it (walking in the dome works best in
// landscape). Only a hint: «ادخل» works either way, so a phone with rotation lock is never stuck.
export default function StartScreen() {
  const router = useRouter();
  const sidekick = useSidekick();
  const { game, ready } = useGame();
  const start = useGameStore((s) => s.start);
  const reset = useGameStore((s) => s.reset);
  const { shown, done: typed } = useTypewriter(SENTENCE);
  const [voiceReady, setVoiceReady] = useState(false);
  const portrait = usePortraitPhone();

  useEffect(() => {
    let live = true;
    const ready = () => live && setVoiceReady(true);
    void preloadVoice().then(ready);
    const id = window.setTimeout(ready, VOICE_WAIT_MS);
    return () => {
      live = false;
      window.clearTimeout(id);
    };
  }, []);

  const done = typed && voiceReady;

  if (!ready) return <main className="flex-1 bg-black" aria-busy="true" />;

  // In the client demo the archive is hidden, so there is nothing to continue: always a fresh start.
  const inProgress = !DEMO && game.started && game.visitOrder.length > 0;

  return (
    // A phone on its side is only ~360px tall: tighter spacing so everything fits without scrolling.
    <main className="flex flex-1 flex-col items-center justify-center gap-8 bg-black p-8 text-center [@media(max-height:500px)]:gap-4 [@media(max-height:500px)]:py-4">
      {/* Full text for screen readers; the visible copy types itself. */}
      <h1 className="sr-only">{SENTENCE}</h1>
      <p aria-hidden className="min-h-[2lh] max-w-xl text-2xl leading-relaxed sm:text-3xl">
        {shown}
      </p>

      {typed && portrait && (
        <div className="fade-in flex flex-col items-center gap-2 text-amber-200" role="note">
          <RotatePhoneIcon />
          <p className="text-base">التجربة أحسن والموبايل بالعرض… لف الموبايل</p>
        </div>
      )}
      {typed && !voiceReady && (
        <p className="text-sm text-zinc-400" aria-live="polite">
          بنجهّز صوت الحارس…
        </p>
      )}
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
              requestFullscreenOnTouch(); // hides the browser bars on Android; nothing on iPhone or computers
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
