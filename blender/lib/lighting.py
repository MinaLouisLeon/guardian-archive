"""Shared night lighting: cool moonlight, one warm practical light, fog.

glTF does not carry fog or world settings, so they are stored as scene
custom properties; they export as glTF scene extras for the site to read.
"""

import bpy

NIGHT_SKY = (0.02, 0.025, 0.05)
FOG_COLOR = (0.05, 0.06, 0.09)
WARM = (1.0, 0.72, 0.42)
MOON = (0.62, 0.7, 1.0)


def setup_night(scene: bpy.types.Scene, warm_at=(1.5, -1.5, 2.0), fog_near=4.0, fog_far=30.0) -> None:
    world = bpy.data.worlds.new("night")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs["Color"].default_value = (*NIGHT_SKY, 1.0)
    world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.4
    scene.world = world

    moon = bpy.data.lights.new("moon", type="SUN")
    moon.color = MOON
    moon.energy = 0.6
    moon_obj = bpy.data.objects.new("light_moon", moon)
    moon_obj.rotation_euler = (0.9, 0.0, 0.6)
    scene.collection.objects.link(moon_obj)

    warm = bpy.data.lights.new("warm", type="POINT")
    warm.color = WARM
    warm.energy = 150.0
    warm.shadow_soft_size = 0.5
    warm_obj = bpy.data.objects.new("light_warm", warm)
    warm_obj.location = warm_at
    scene.collection.objects.link(warm_obj)

    scene["fog_color"] = list(FOG_COLOR)
    scene["fog_near"] = fog_near
    scene["fog_far"] = fog_far
    scene["background"] = list(NIGHT_SKY)
