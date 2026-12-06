// Runs Blender headless to build and export scenes to public/scenes/.
// Usage: pnpm scenes [scene_name ...]
// Blender is found via BLENDER_PATH, then the default Windows install, then PATH.
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import path from "node:path";

function findBlender() {
  if (process.env.BLENDER_PATH) return process.env.BLENDER_PATH;
  const root = "C:/Program Files/Blender Foundation";
  if (process.platform === "win32" && existsSync(root)) {
    const versions = readdirSync(root)
      .filter((d) => existsSync(path.join(root, d, "blender.exe")))
      .sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
    if (versions.length) return path.join(root, versions[0], "blender.exe");
  }
  return "blender";
}

const blender = findBlender();
const args = ["-b", "--factory-startup", "--python-exit-code", "1", "--python", "blender/export_all.py", "--", ...process.argv.slice(2)];
console.log(`[scenes] using ${blender}`);
const result = spawnSync(blender, args, { stdio: "inherit" });
if (result.error) {
  console.error(`[scenes] could not start Blender: ${result.error.message}. Set BLENDER_PATH.`);
  process.exit(1);
}
process.exit(result.status ?? 1);
