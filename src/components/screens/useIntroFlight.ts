"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/** One camera flight between two stations. */
export const FLIGHT_MS = 3200;
/** A breath after the guardian's line ends, before the camera moves on. */
export const PAUSE_MS = 700;
/** If a station's line never starts (no line, a stuck engine), the camera moves on after this. */
export const NO_LINE_MS = 15000;

/** Where the guardian's line at the current station is. */
export type LinePhase = "waiting" | "speaking" | "done";

/** Ease in and out, so each flight starts and lands softly. */
export const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/** How long to wait at a station before flying on, or null to keep waiting (the guardian is speaking). */
export function waitFor(phase: LinePhase): number | null {
  if (phase === "speaking") return null;
  return phase === "done" ? PAUSE_MS : NO_LINE_MS;
}

/**
 * The dome's intro as an automatic flight (no scroll): the camera rests at each station while the guardian
 * says its line, then flies to the next one. It stops at station `stopAt` (default: the last). `progress` (0..1 along the
 * stations) drives the scene exactly as the scroll used to. `skip()` (a tap on the guardian's bubble) flies
 * on at once; the guardian's line stops by itself when it leaves its seat.
 */
export function useIntroFlight({
  count,
  calm,
  active,
  phaseAt,
  stopAt,
}: {
  count: number;
  /** The station the flight ends at (later stations stay on the path but are not flown to). */
  stopAt?: number;
  calm: boolean;
  active: boolean;
  /** Where the guardian's line at station `i` is. */
  phaseAt: (i: number) => LinePhase;
}) {
  const last = stopAt ?? count - 1;
  const [at, setAt] = useState(0);
  const phase = phaseAt(at);
  const [progress, setProgress] = useState(0);
  const shown = useRef(0);
  const goal = at / (count - 1);
  const arrived = progress === goal;

  // Fly from wherever the camera is to station `at`.
  useEffect(() => {
    const from = shown.current;
    if (from === goal) return;
    const ms = calm ? 0 : FLIGHT_MS;
    let start: number | null = null;
    let id = 0;
    const step = (now: number) => {
      start ??= now;
      const t = ms === 0 ? 1 : Math.min(1, (now - start) / ms);
      const p = t >= 1 ? goal : from + (goal - from) * ease(t);
      shown.current = p;
      setProgress(p);
      if (t < 1) id = requestAnimationFrame(step);
    };
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, [goal, calm]);

  const advance = useCallback(() => setAt((a) => Math.min(last, a + 1)), [last]);

  // Resting at a station: fly on once the line has ended.
  useEffect(() => {
    if (!active || !arrived || at >= last) return;
    const ms = waitFor(phase);
    if (ms === null) return;
    const id = window.setTimeout(advance, ms);
    return () => window.clearTimeout(id);
  }, [active, arrived, at, last, phase, advance]);

  const skip = useCallback(() => {
    if (arrived && at < last) advance();
  }, [arrived, at, last, advance]);

  return { at, progress, arrived, skip, last };
}
