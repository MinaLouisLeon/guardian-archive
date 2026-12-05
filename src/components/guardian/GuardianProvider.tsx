"use client";

import "@mihawk-solutions/sidekick-react/styles.css";
import { useEffect, useMemo } from "react";
import { usePathname } from "next/navigation";
import { Sidekick, SidekickControls, SidekickProvider } from "@mihawk-solutions/sidekick-react";
import { script } from "../../../content/registry";
import { createConditions } from "@/engine/conditions";
import { hydrateGameStore, useGameStore } from "@/engine/store";
import { labelsAr } from "@/components/sidekick/labels.ar";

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
    <SidekickProvider script={script} route={pathname} dir="rtl" labels={labelsAr} conditions={conditions}>
      {children}
      <Sidekick />
      <div className="fixed bottom-3 start-3 z-50">
        <SidekickControls />
      </div>
    </SidekickProvider>
  );
}
