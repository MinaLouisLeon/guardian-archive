"use client";

import { useEffect, useRef, useState } from "react";
import { touchWalk } from "@/components/scene/touchInput";
import { stickInput } from "@/components/scene/walk";

/** How far the thumb can travel from the centre, as a share of the stick's width (56px on the 144px stick). */
const TRAVEL = 0.39;

/**
 * The walking joystick for touch screens: a fixed stick at the bottom left (144px, 112px on short screens) (the right half of the screen is
 * for looking around). It writes its push to `touchWalk`, which the scene reads every frame. Kept clear of the
 * notch and the home bar with the safe-area insets (the viewport is `cover`, see app/layout.tsx). The
 * guardian's sound/guardian controls live on the other side (bottom right in RTL).
 */
export default function WalkStick({ frozen = false }: { frozen?: boolean }) {
  const base = useRef<HTMLDivElement>(null);
  const pointer = useRef<number | null>(null);
  const [thumb, setThumb] = useState({ x: 0, y: 0 });

  useEffect(
    () => () => {
      touchWalk.forward = 0;
      touchWalk.strafe = 0;
    },
    [],
  );

  const set = (e: React.PointerEvent) => {
    const box = base.current?.getBoundingClientRect();
    if (!box) return;
    const radius = box.width * TRAVEL; // the stick is smaller on short screens
    let dx = e.clientX - (box.left + box.width / 2);
    let dy = e.clientY - (box.top + box.height / 2);
    const len = Math.hypot(dx, dy);
    if (len > radius) {
      dx = (dx / len) * radius;
      dy = (dy / len) * radius;
    }
    setThumb({ x: dx, y: dy });
    const input = stickInput(dx, dy, radius);
    touchWalk.forward = input.forward;
    touchWalk.strafe = input.strafe;
  };

  const stop = (e: React.PointerEvent) => {
    if (e.pointerId !== pointer.current) return;
    pointer.current = null;
    setThumb({ x: 0, y: 0 });
    touchWalk.forward = 0;
    touchWalk.strafe = 0;
  };

  return (
    <div
      ref={base}
      role="group"
      aria-label="عصا المشي"
      aria-disabled={frozen}
      className={`fixed z-20 size-36 touch-none [@media(max-height:500px)]:size-28 select-none rounded-full border border-white/30 bg-white/10 transition-opacity ${frozen ? "opacity-30" : ""}`}
      style={{
        left: "max(1.5rem, env(safe-area-inset-left))",
        bottom: "max(1.5rem, env(safe-area-inset-bottom))",
      }}
      onPointerDown={(e) => {
        if (pointer.current !== null) return;
        pointer.current = e.pointerId;
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // a pointer the browser no longer knows: keep going without capture
        }
        set(e);
      }}
      onPointerMove={(e) => e.pointerId === pointer.current && set(e)}
      onPointerUp={stop}
      onPointerCancel={stop}
    >
      <div
        aria-hidden
        className="absolute left-1/2 top-1/2 size-16 rounded-full [@media(max-height:500px)]:size-12 border border-white/50 bg-white/30"
        style={{ transform: `translate(calc(-50% + ${thumb.x}px), calc(-50% + ${thumb.y}px))` }}
      />
    </div>
  );
}
