import { describe, expect, it, vi } from "vitest";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { preloadVoice, voiceFiles } from "./voice";

describe("guardian voice", () => {
  it("every recording in the manifest exists in public/", () => {
    const files = voiceFiles();
    expect(files.length).toBeGreaterThan(0);
    for (const src of files) expect(existsSync(join(process.cwd(), "public", src))).toBe(true);
  });

  it("downloads each recording once, and a failed file does not block the rest", async () => {
    const fetcher = vi.fn(async (src: string) => {
      if (src === voiceFiles()[0]) throw new Error("offline");
      return new Response("mp3");
    });
    await preloadVoice(fetcher as unknown as typeof fetch);
    await preloadVoice(fetcher as unknown as typeof fetch);
    expect(fetcher).toHaveBeenCalledTimes(voiceFiles().length);
  });
});
