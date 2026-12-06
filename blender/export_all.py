"""Build every scene in blender/scenes/ and export it to public/scenes/<name>.glb, and every character in
blender/characters/ to public/sidekick/<name>.glb (plus its fallback image, <name>.webp, when it has one).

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
CHARACTERS_DIR = os.path.join(BLENDER_DIR, "characters")
OUT_DIR = os.path.join(REPO_DIR, "public", "scenes")
SIDEKICK_DIR = os.path.join(REPO_DIR, "public", "sidekick")
# Avatars sit in a small corner canvas next to a scene, so their budget is much smaller.
AVATAR_MAX_TRIANGLES = 40_000
AVATAR_MAX_BYTES = 1_500_000

sys.path.insert(0, BLENDER_DIR)

from lib import export, scale  # noqa: E402


def _scripts(folder: str) -> list[str]:
    if not os.path.isdir(folder):
        return []
    return sorted(f[:-3] for f in os.listdir(folder) if f.endswith(".py") and not f.startswith("_"))


def scene_names(requested: list[str]) -> list[str]:
    available = _scripts(SCENES_DIR) + _scripts(CHARACTERS_DIR)
    if not requested:
        return available
    missing = [r for r in requested if r not in available]
    if missing:
        raise SystemExit(f"Unknown scene(s): {missing}. Available: {available}")
    return requested


def is_character(name: str) -> bool:
    return name in _scripts(CHARACTERS_DIR)


def load(name: str):
    folder = CHARACTERS_DIR if is_character(name) else SCENES_DIR
    spec = importlib.util.spec_from_file_location(f"scene_{name}", os.path.join(folder, f"{name}.py"))
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def main() -> int:
    args = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    failed = 0
    for name in scene_names(args):
        try:
            scene = scale.reset_scene()
            module = load(name)
            module.build(scene)
            if is_character(name):
                report = export.export_glb(os.path.join(SIDEKICK_DIR, f"{name}.glb"),
                                           **getattr(module, "EXPORT_OPTIONS", {}))
                report["within_budget"] = (report["triangles"] <= AVATAR_MAX_TRIANGLES
                                           and report["bytes"] <= AVATAR_MAX_BYTES)
                if hasattr(module, "render_fallback"):
                    image = os.path.join(SIDEKICK_DIR, f"{name}.webp")
                    module.render_fallback(image)
                    report["fallback"] = image
            else:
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
