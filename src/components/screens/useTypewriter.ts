"use client";

import { useEffect, useState } from "react";

/**
 * Reveals `text` one character at a time. Under reduced motion the whole text shows on the first tick.
 * State is set only from the timer callback, never synchronously in the effect.
 */
export function useTypewriter(text: string, msPerChar = 70): { shown: string; done: boolean } {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const id = window.setInterval(() => {
      setCount((c) => {
        const next = calm ? text.length : Math.min(text.length, c + 1);
        if (next >= text.length) window.clearInterval(id);
        return next;
      });
    }, msPerChar);
    return () => window.clearInterval(id);
  }, [text, msPerChar]);

  return { shown: text.slice(0, count), done: count >= text.length };
}
