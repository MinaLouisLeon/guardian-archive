import { defineVoiceConfig } from "@mihawk-solutions/sidekick-voice";

// `pnpm voice:build` turns recordings/ar/<line-id>.wav (made by `pnpm voice:generate` with the owner's
// custom ElevenLabs voice) into optimised MP3s and a word-timing manifest in public/sidekick/voice/ar/.
// The script stays the ground truth: words are timed with whisper.cpp and aligned to it.
// The Whisper model is machine-local (not in git): a multilingual ggml model that knows Arabic, at
// models/ggml-small.bin (here a hard link to the owner's shared models folder).
export default defineVoiceConfig({
  scripts: { ar: "./content/registry.ts" },
  recordings: "./recordings",
  out: "./public/sidekick/voice",
  publicPath: "/sidekick/voice",
  whisper: { bin: "whisper-cli", models: { ar: "./models/ggml-small.bin" } },
  loudness: -16,
});
