"""Named empties the site reads from the GLB.

- seat_01, seat_02, ... : camera stations, mapped to Sidekick seats in memory.json.
- hotspot_<id>          : interactive points.
- trace_<1-4>           : hidden trace hotspots (the secret).
"""

import bpy
from mathutils import Vector


def _empty(name: str, location, display: str, size: float) -> bpy.types.Object:
    obj = bpy.data.objects.new(name, None)
    obj.empty_display_type = display
    obj.empty_display_size = size
    obj.location = location
    bpy.context.scene.collection.objects.link(obj)
    return obj


def add_seat(index: int, location, look_at) -> bpy.types.Object:
    """A camera station aimed at look_at.

    The glTF exporter converts empties' local axes too (Blender +Y -> glTF -Z,
    Blender +Z -> glTF +Y). Tracking +Y with +Z up here means that in the GLB
    the node looks down -Z with +Y up, so the site can copy a seat's world
    transform straight onto a three.js camera.
    """
    obj = _empty(f"seat_{index:02d}", location, "SINGLE_ARROW", 0.5)
    direction = Vector(look_at) - Vector(location)
    obj.rotation_mode = "QUATERNION"
    obj.rotation_quaternion = direction.to_track_quat("Y", "Z")
    return obj


def add_hotspot(hotspot_id: str, location) -> bpy.types.Object:
    return _empty(f"hotspot_{hotspot_id}", location, "SPHERE", 0.2)


def add_trace(trace: int, location) -> bpy.types.Object:
    if trace not in (1, 2, 3, 4):
        raise ValueError("trace must be 1-4")
    return _empty(f"trace_{trace}", location, "SPHERE", 0.15)
