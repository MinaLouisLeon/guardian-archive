"""M0 test scene: a cube on a floor, to prove the build -> GLB pipeline."""

import bpy

from lib import lighting, markers, materials


def build(scene: bpy.types.Scene) -> None:
    bpy.ops.mesh.primitive_plane_add(size=10, location=(0, 0, 0))
    floor = bpy.context.active_object
    floor.name = "floor"
    materials.assign(floor, materials.solid("stone", (0.35, 0.32, 0.28), roughness=0.95))

    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 0.5))
    cube = bpy.context.active_object
    cube.name = "test_cube"
    bevel = cube.modifiers.new("soft", "BEVEL")
    bevel.width = 0.08
    bevel.segments = 3
    materials.assign(cube, materials.solid("sandstone", (0.8, 0.66, 0.45), roughness=0.7))

    lighting.setup_night(scene, warm_at=(1.5, -1.5, 2.0))

    markers.add_seat(1, location=(3.0, -4.0, 1.6), look_at=(0, 0, 0.5))
    markers.add_hotspot("test", location=(0, 0, 1.2))
