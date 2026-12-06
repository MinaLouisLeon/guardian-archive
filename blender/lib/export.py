"""Compressed GLB export with a budget report (see CLAUDE.md)."""

import os

import bpy

MAX_TRIANGLES = 150_000
MAX_BYTES = 8 * 1024 * 1024


def count_triangles(scene: bpy.types.Scene) -> int:
    depsgraph = bpy.context.evaluated_depsgraph_get()
    total = 0
    for obj in scene.objects:
        if obj.type != "MESH":
            continue
        mesh = obj.evaluated_get(depsgraph).to_mesh()
        mesh.calc_loop_triangles()
        total += len(mesh.loop_triangles)
        obj.evaluated_get(depsgraph).to_mesh_clear()
    return total


def export_glb(path: str, **options) -> dict:
    """Export the whole scene to a Draco-compressed, Y-up GLB and report its budget. `options` are extra
    glTF exporter settings (e.g. animation settings for an animated character)."""
    os.makedirs(os.path.dirname(path), exist_ok=True)
    scene = bpy.context.scene
    triangles = count_triangles(scene)

    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        export_yup=True,
        export_apply=True,
        export_extras=True,
        export_lights=True,
        # SPEC (default) multiplies by 683 lm/W, which blows out three.js's
        # standard lights; COMPAT gives unitless strengths that match Blender's look.
        export_import_convert_lighting_mode="COMPAT",
        export_cameras=False,
        export_image_format="WEBP",
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6,
        **options,
    )

    size = os.path.getsize(path)
    report = {
        "path": path,
        "triangles": triangles,
        "bytes": size,
        "within_budget": triangles <= MAX_TRIANGLES and size <= MAX_BYTES,
    }
    return report
