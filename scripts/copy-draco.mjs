// Copies the Draco decoder that matches the installed three.js into public/draco/,
// so GLB scenes decode without fetching from a third-party CDN. Runs on postinstall.
import { cpSync, existsSync } from "node:fs";

const from = "node_modules/three/examples/jsm/libs/draco/gltf";
if (!existsSync(from)) {
  console.warn("[draco] three is not installed; skipping");
  process.exit(0);
}
cpSync(from, "public/draco", { recursive: true });
console.log("[draco] decoder copied to public/draco/");
