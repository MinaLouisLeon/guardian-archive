"""Scene reset and units: 1 Blender unit = 1 meter."""

import bpy


def reset_scene() -> bpy.types.Scene:
    """Empty the current file so each scene builds from a clean slate."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    setup_units(scene)
    return scene


def setup_units(scene: bpy.types.Scene) -> None:
    units = scene.unit_settings
    units.system = "METRIC"
    units.scale_length = 1.0
    units.length_unit = "METERS"
