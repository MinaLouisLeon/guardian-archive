"use client";

import { useState } from "react";

type Props = { holes: number; plants: number; max?: number };

const HOLE_SLOTS = Array.from({ length: 12 }, (_, i) => ({ x: 28 + (i % 4) * 48, y: 52 + Math.floor(i / 4) * 34 }));
const PLANT_X = [60, 120, 180];

function Stone({ holes, plants, size }: Props & { size: string }) {
  return (
    <svg viewBox="0 0 240 180" className={size} role="img" aria-label={`حجر المقبرة: ${holes} ثقب، ${plants} نبتة`}>
      <rect x="8" y="24" width="224" height="148" rx="10" fill="#8d8576" stroke="#5a5448" strokeWidth="3" />
      {HOLE_SLOTS.map((s, i) => (
        <ellipse
          key={i}
          cx={s.x + 20}
          cy={s.y + 14}
          rx={i < holes ? 14 : 5}
          ry={i < holes ? 11 : 4}
          fill={i < holes ? "#14120e" : "#6f6859"}
        />
      ))}
      {PLANT_X.map((x, i) =>
        i < plants ? (
          <g key={i} stroke="#6cbf6a" strokeWidth="3" strokeLinecap="round" fill="none">
            <path d={`M${x} 24 V6`} />
            <path d={`M${x} 14 q-9 -2 -11 -9`} />
            <path d={`M${x} 10 q9 -2 11 -9`} />
          </g>
        ) : null,
      )}
    </svg>
  );
}

// The journey's counter: holes = what people erased, plants = the sea getting closer. Tap to see it closer.
// SVG placeholder; the real model is a Blender stone from the Shatby necropolis.
export default function Gravestone({ holes, plants, onOpen }: Props & { onOpen?: () => void }) {
  const [zoom, setZoom] = useState(false);
  return (
    <>
      <button
        className="w-28 shrink-0 rounded-lg p-1 outline-offset-2 hover:bg-white/5"
        aria-label="حجر المقبرة، اضغط للتكبير"
        onClick={() => {
          setZoom(true);
          onOpen?.();
        }}
      >
        <Stone holes={holes} plants={plants} size="w-full" />
      </button>

      {zoom && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="حجر المقبرة"
          className="fixed inset-0 z-40 flex flex-col items-center justify-center gap-4 bg-black/85 p-6"
          onClick={() => setZoom(false)}
        >
          <Stone holes={holes} plants={plants} size="w-full max-w-lg" />
          <p>
            ثقوب: {holes} · نباتات: {plants}
          </p>
          <button className="rounded border border-white/40 px-4 py-2" onClick={() => setZoom(false)} autoFocus>
            تمام
          </button>
        </div>
      )}
    </>
  );
}
