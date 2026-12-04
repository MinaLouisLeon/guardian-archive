import "@mihawk-solutions/sidekick-react/styles.css";
import { Sidekick, SidekickControls, SidekickProvider, SidekickSeat } from "@mihawk-solutions/sidekick-react";
import LazySceneViewer from "@/components/scene/LazySceneViewer";
import { labelsAr } from "@/components/sidekick/labels.ar";
import { sandboxScript } from "./script.ar";

// M0 pipeline check: Blender GLB in R3F + Sidekick in RTL with an Arabic bubble.
export default function SandboxPage() {
  return (
    <SidekickProvider script={sandboxScript} route="/sandbox" dir="rtl" labels={labelsAr}>
      <main className="flex h-dvh flex-col overflow-hidden">
        <section className="relative min-h-0 flex-1" aria-label="مشهد تجريبي">
          <LazySceneViewer src="/scenes/00_test.glb" seat="seat_01" />
        </section>
        <section className="flex items-center justify-between gap-4 p-6">
          <SidekickSeat id="sandbox.intro" />
          <SidekickControls />
        </section>
      </main>
      <Sidekick />
    </SidekickProvider>
  );
}
