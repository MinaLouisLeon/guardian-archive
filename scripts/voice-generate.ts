// Generates the guardian's recordings with the owner's custom ElevenLabs voice.
// Usage: pnpm voice:generate [line-id ...] [--force]
//   - text: the directed version of each line (content/voice/guardian.voice.ar.ts, Eleven v3 audio tags)
//   - out:  recordings/ar/<line-id>.wav (what `sidekick-voice build` turns into MP3s + word timings)
// Existing recordings are kept unless --force. The key is read from .env (ELEVENLABS_API_KEY) and never
// printed. Run with Node's type stripping (see package.json).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { voiceDirections } from "../content/voice/guardian.voice.ar.ts";

const VOICE_ID = "kEDv2ZgSLnaTwiSk5WDm"; // «gaurdian», the owner's custom voice (Voice Design)
const MODEL = "eleven_v3"; // reads [audio tags] as directions
const STABILITY = 0.5; // v3: 0 creative, 0.5 natural, 1 robust
const OUT = join("recordings", "ar");

function apiKey(): string {
  const line = readFileSync(".env", "utf8").split(/\r?\n/).find((l) => l.startsWith("ELEVENLABS_API_KEY="));
  const key = line?.slice("ELEVENLABS_API_KEY=".length).trim().replace(/^["']|["']$/g, "");
  if (!key) throw new Error("ELEVENLABS_API_KEY is missing from .env");
  return key;
}

/** A WAV file around raw 16-bit little-endian mono PCM. */
function wav(pcm: Buffer, rate: number): Buffer {
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(1, 22); // mono
  header.writeUInt32LE(rate, 24);
  header.writeUInt32LE(rate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}

async function speak(key: string, text: string): Promise<{ pcm: Buffer; rate: number }> {
  // 44.1 kHz PCM needs a higher plan on some accounts; fall back to 24 kHz.
  for (const rate of [44100, 24000]) {
    const res = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${VOICE_ID}?output_format=pcm_${rate}`,
      {
        method: "POST",
        headers: { "xi-api-key": key, "content-type": "application/json", accept: "audio/pcm" },
        body: JSON.stringify({ text, model_id: MODEL, language_code: "ar", voice_settings: { stability: STABILITY } }),
      },
    );
    if (res.ok) return { pcm: Buffer.from(await res.arrayBuffer()), rate };
    const detail = (await res.text()).slice(0, 300);
    if (rate === 44100 && (res.status === 403 || res.status === 400)) continue;
    throw new Error(`ElevenLabs ${res.status}: ${detail}`);
  }
  throw new Error("no output format accepted");
}

const args = process.argv.slice(2);
const force = args.includes("--force");
const wanted = args.filter((a) => !a.startsWith("--"));
const ids = wanted.length ? wanted : Object.keys(voiceDirections);
const key = apiKey();
mkdirSync(OUT, { recursive: true });
for (const id of ids) {
  const text = voiceDirections[id];
  if (!text) throw new Error(`no voice direction for ${id}`);
  const file = join(OUT, `${id}.wav`);
  if (existsSync(file) && !force) {
    console.log(`[voice] skip ${id} (exists; --force to redo)`);
    continue;
  }
  const { pcm, rate } = await speak(key, text);
  writeFileSync(file, wav(pcm, rate));
  console.log(`[voice] ${id}: ${(pcm.length / 2 / rate).toFixed(1)} s at ${rate} Hz → ${file}`);
}
