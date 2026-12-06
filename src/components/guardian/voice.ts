import type { Manifest } from "@mihawk-solutions/sidekick-react";
import manifest from "../../../public/sidekick/voice/ar/manifest.json";

/**
 * The guardian's voice: MP3s and word timings built by `pnpm voice:build` from the recordings made with the
 * owner's custom ElevenLabs voice. Bundled into the app (not fetched by URL), so the voice is known the
 * moment «ادخل» turns it on: no manifest download between the tap and the first line.
 */
export const VOICE: Manifest = manifest;

/** Every recording the voice can play, once each. */
export function voiceFiles(voice: Manifest = VOICE): string[] {
  return [...new Set(Object.values(voice.lines).map((line) => line.src))];
}

/** How long the start page waits for the voice before «ادخل» is offered anyway (slow networks). */
export const VOICE_WAIT_MS = 8000;

let loading: Promise<void> | null = null;

/**
 * Downloads every recording once per page load, so they are in the browser's cache before the visitor
 * enters (the files are served as immutable, see next.config.ts). Resolves when all have arrived; a file
 * that fails does not block the others (it is fetched again when its line plays).
 */
export function preloadVoice(fetcher: typeof fetch = fetch): Promise<void> {
  loading ??= Promise.all(
    voiceFiles().map((src) =>
      fetcher(src)
        .then((response) => (response.ok ? response.blob() : null))
        .catch(() => null),
    ),
  ).then(() => undefined);
  return loading;
}
