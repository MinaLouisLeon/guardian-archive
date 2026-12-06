/**
 * The client demo: only the start page and the dome page are open. Every other page (meet, city,
 * archive, memories, ending, debug) sends the visitor back to the start page (see proxy.ts), the start
 * page always offers a fresh journey, and the dome ends on a "to be continued" card instead of going
 * on to the secret room. Set to `false` to open the whole site again.
 */
export const DEMO = true;

/** Pages hidden while DEMO is on (path prefixes). */
export const DEMO_HIDDEN = ["/meet", "/city", "/archive", "/memory", "/ending", "/debug"] as const;
