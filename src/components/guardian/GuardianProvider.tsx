"use client";

import "@mihawk-solutions/sidekick-react/styles.css";
import { useEffect, useMemo } from "react";
import { usePathname } from "next/navigation";
import { Sidekick, SidekickControls, SidekickProvider } from "@mihawk-solutions/sidekick-react";
import { script } from "../../../content/registry";
import { createConditions } from "@/engine/conditions";
import { hydrateGameStore, useGameStore } from "@/engine/store";
import { labelsAr } from "@/components/sidekick/labels.ar";
import { guardianAvatar } from "./avatar";

/**
 * How the guardian travels between seats: a critically damped spring. Sidekick's default (stiffness 170)
 * settles in about half a second, which felt rushed; 14 makes each flight a slow glide of ~1.5–2 s.
 * Lower is slower. (Forwarded to the engine by patches/@mihawk-solutions__sidekick-react@1.2.0.patch.)
 */
const TRAVEL = { stiffness: 14 } as const;

/**
 * The guardian's voice: MP3s and word timings built by `pnpm voice:build` from the recordings made with
 * the owner's custom ElevenLabs voice. A URL, so it is fetched only once the visitor turns the voice on
 * («ادخل» does). Lines without a recording play as text.
 */
const VOICE = "/sidekick/voice/ar/manifest.json";

/**
 * One guardian for the whole app, mounted in the root layout so it lives through navigation.
 * It also reads the save once (in an effect, never during render).
 */
export default function GuardianProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const conditions = useMemo(() => createConditions(() => useGameStore.getState().game), []);

  useEffect(() => {
    void hydrateGameStore(useGameStore);
  }, []);

  return (
    <SidekickProvider script={script} route={pathname} dir="rtl" labels={labelsAr} conditions={conditions} spring={TRAVEL} voice={VOICE}>
      {children}
      <Sidekick avatar={guardianAvatar} />
      <div className="fixed bottom-3 start-3 z-50">
        <SidekickControls />
      </div>
    </SidekickProvider>
  );
}
