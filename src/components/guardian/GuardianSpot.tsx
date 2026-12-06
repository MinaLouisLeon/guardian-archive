"use client";

import { useRef } from "react";
import type { CSSProperties } from "react";
import { SidekickAnchor } from "@mihawk-solutions/sidekick-react";

/**
 * A place on the page where the guardian stands while it says one of the given seats' lines: an
 * invisible box the size of the guardian (176px, 120px on narrow phones, 96px on short screens such as a phone on
 * its side; see --sidekick-size in
 * app/globals.css) and a Sidekick anchor that follows it. When the page plays one of these seats with
 * `goTo()`, the guardian flies here. Position the box with `className` / `style` (for example
 * `absolute`, `fixed`, offsets), relative to what the line is about.
 */
export default function GuardianSpot({
  seats,
  className = "absolute",
  style,
}: {
  seats: readonly string[];
  className?: string;
  style?: CSSProperties;
}) {
  const box = useRef<HTMLDivElement>(null);
  return (
    <>
      <div ref={box} aria-hidden className={`pointer-events-none size-44 max-sm:size-30 [@media(max-height:500px)]:size-24 ${className}`} style={style} />
      {seats.map((id) => (
        <SidekickAnchor key={id} id={id} target={box} />
      ))}
    </>
  );
}
