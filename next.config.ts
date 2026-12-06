import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  // The guardian's recordings are named by a hash of the audio (sidekick-voice), so a new recording gets a
  // new name: browsers may keep each file forever and returning visitors never download it again.
  async headers() {
    return [
      {
        source: "/sidekick/voice/:locale/:file*.mp3",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
