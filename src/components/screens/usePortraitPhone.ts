"use client";

import { useSyncExternalStore } from "react";

/** A touch phone held upright: the only case where the start page asks the visitor to turn it. */
const QUERY = "(orientation: portrait) and (pointer: coarse) and (max-width: 767.98px)";

function subscribe(onChange: () => void) {
  const media = window.matchMedia(QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

/** True while the visitor holds a phone upright; false on the server, computers and tablets. Updates on rotation. */
export function usePortraitPhone(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false,
  );
}

/** True on touch screens (phones and tablets), where walking uses the on-screen joystick. False on the server. */
export function useTouchScreen(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const media = window.matchMedia("(pointer: coarse)");
      media.addEventListener("change", onChange);
      return () => media.removeEventListener("change", onChange);
    },
    () => window.matchMedia("(pointer: coarse)").matches,
    () => false,
  );
}

/**
 * Asks for full screen on touch devices (it hides the browser bars, which matters most in landscape).
 * Must run inside a tap. Android allows it; iPhone Safari has no full screen for pages, so nothing happens.
 */
export function requestFullscreenOnTouch(): void {
  if (!window.matchMedia("(pointer: coarse)").matches) return;
  const root = document.documentElement;
  if (document.fullscreenElement || typeof root.requestFullscreen !== "function") return;
  root.requestFullscreen({ navigationUI: "hide" }).catch(() => {});
}
