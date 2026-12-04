"""Build every scene in blender/scenes/ and export it to public/scenes/<name>.glb.

Run headless (normally through `pnpm scenes`):
    blender -b --factory-startup --python blender/export_all.py -- [scene_name ...]
With no names, every scene script is exported.
"""

import importlib.util
import json
import os
import sys
import traceback

BLENDER_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_DIR = os.path.dirname(BLENDER_DIR)
SCENES_DIR = os.path.join(BLENDER_DIR, "scenes")
OUT_DIR = os.path.join(REPO_DIR, "public", "scenes")

sys.path.insert(0, BLENDER_DIR)

from lib import export, scale  # noqa: E402


def scene_names(requested: list[str]) -> list[str]:
    available = sorted(
        f[:-3] for f in os.listdir(SCENES_DIR) if f.endswith(".py") and not f.startswith("_")
    )
    if not requested:
        return available
    missing = [r for r in requested if r not in available]
    if missing:
        raise SystemExit(f"Unknown scene(s): {missing}. Available: {available}")
    return requested


def load(name: str):
    spec = importlib.util.spec_from_file_location(f"scene_{name}", os.path.join(SCENES_DIR, f"{name}.py"))
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def main() -> int:
    args = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    failed = 0
    for name in scene_names(args):
        try:
            scene = scale.reset_scene()
            load(name).build(scene)
            report = export.export_glb(os.path.join(OUT_DIR, f"{name}.glb"))
            status = "OK" if report["within_budget"] else "OVER BUDGET"
            print(f"[scenes] {status} {name}: {report['triangles']} tris, {report['bytes'] / 1024:.1f} KB")
            print("[scenes-json] " + json.dumps({"scene": name, **report}))
        except Exception:
            failed += 1
            print(f"[scenes] FAILED {name}")
            traceback.print_exc()
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
