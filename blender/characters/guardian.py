"""The guardian mascot (Sidekick avatar): the owner's AI-generated model.

Source (owner's choice): img-ref/guardian-mascot/base_basic_shaded.glb — one fused mesh of 500k triangles
with a 2K texture whose lighting is painted in (it drives the material's emission, so it shows as-is
under any light). The earlier versions (marble keeper, procedural v2, the cloth-simulated sculpt) are
retired.

This script makes it usable as a web avatar:
  - lighter: decimated to TARGET_TRIS (UVs and the texture kept),
  - framed for Sidekick's fixed avatar camera,
  - the nodes and shape keys Sidekick requires, so it is accepted (otherwise it falls back to the flat
    image): Head (the root everything hangs from), Eye_L / Eye_R (empties for now: the eyes are part of
    the fused mesh), and the 10 shape keys as placeholders with no movement yet.
Expressions, gaze and motion come next, as the owner directs.

Note: img-ref/ is not in git; the source file must be present to rebuild.
"""

import math
import os

import bpy
from mathutils import Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(HERE))
SOURCE = os.path.join(REPO, "img-ref", "guardian-mascot", "base_basic_shaded.glb")

TARGET_TRIS = 40_000
# Sidekick's avatar canvas (sidekick-avatars scene.js): camera at (0, 0.5, 3.6) glTF looking at (0, 0.5, 0),
# 22° vertical field of view: ~1.4 units tall around a height of 0.5, no auto-fit.
FIT_HEIGHT = 1.32          # the bust's height on the canvas
FIT_BOTTOM = -0.2          # where its base sits (the canvas shows down to about -0.2)
EYE_HEIGHT = 0.73          # fraction of the bust's height where the eyes are (for the eye nodes)
EYE_SPREAD = 0.045         # fraction of the bust's width between the centre and each eye

REQUIRED_KEYS = ("smile", "smile_L", "smile_R", "blink_L", "blink_R", "lid_half", "mouth_open",
                 "brow_up", "brow_down", "surprised")

EXPORT_OPTIONS = {
    "export_try_sparse_sk": True,   # the placeholder keys move nothing: stored as almost nothing
    "export_morph_normal": False,
}


def _import():
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=SOURCE)
    meshes = [o for o in bpy.data.objects if o not in before and o.type == "MESH"]
    if len(meshes) != 1:
        raise RuntimeError(f"expected one mesh in {SOURCE}, found {len(meshes)}")
    return meshes[0]


def _lighten(obj):
    tris = sum(len(p.vertices) - 2 for p in obj.data.polygons)
    if tris > TARGET_TRIS:
        dec = obj.modifiers.new("lighter", "DECIMATE")
        dec.ratio = TARGET_TRIS / tris
        # Apply through the data (the operator needs a viewport context, which headless runs lack).
        bpy.context.view_layer.update()
        mesh = bpy.data.meshes.new_from_object(obj.evaluated_get(bpy.context.evaluated_depsgraph_get()))
        old = obj.data
        obj.modifiers.clear()
        obj.data = mesh
        bpy.data.meshes.remove(old)
    return sum(len(p.vertices) - 2 for p in obj.data.polygons)


def _frame(obj):
    """Bake the transform into the mesh, then scale and move it to Sidekick's frame (front stays -Y)."""
    bpy.context.view_layer.update()
    obj.data.transform(obj.matrix_world)
    obj.matrix_world = Matrix.Identity(4)
    xs, ys, zs = zip(*[v.co for v in obj.data.vertices])
    height = max(zs) - min(zs)
    s = FIT_HEIGHT / height
    centre = Vector(((max(xs) + min(xs)) / 2, (max(ys) + min(ys)) / 2, min(zs)))
    obj.data.transform(Matrix.Translation((0, 0, FIT_BOTTOM)) @ Matrix.Scale(s, 4) @ Matrix.Translation(-centre))
    xs, ys, zs = zip(*[v.co for v in obj.data.vertices])
    return {"width": max(xs) - min(xs), "front": min(ys), "bottom": min(zs), "top": max(zs)}


def _sidekick_parts(obj, box):
    """Head (the root of the figure), the eye nodes, and the placeholder shape keys."""
    head = bpy.data.objects.new("Head", None)
    bpy.context.scene.collection.objects.link(head)
    head.location = (0, 0, box["bottom"] + (box["top"] - box["bottom"]) * 0.45)  # a neck-level pivot
    bpy.context.view_layer.update()
    obj.parent = head
    obj.matrix_parent_inverse = head.matrix_world.inverted()
    eye_z = box["bottom"] + (box["top"] - box["bottom"]) * EYE_HEIGHT
    for name, side in (("Eye_L", 1), ("Eye_R", -1)):
        eye = bpy.data.objects.new(name, None)
        bpy.context.scene.collection.objects.link(eye)
        eye.location = (side * box["width"] * EYE_SPREAD, box["front"] * 0.6, eye_z)
        eye.parent = head
        eye.matrix_parent_inverse = head.matrix_world.inverted()
    obj.shape_key_add(name="Basis", from_mix=False)
    for key in REQUIRED_KEYS:
        obj.shape_key_add(name=key, from_mix=False)
    obj.active_shape_key_index = 0
    obj.name = obj.data.name = "guardian"


def build(scene: bpy.types.Scene) -> None:
    obj = _import()
    tris = _lighten(obj)
    box = _frame(obj)
    _sidekick_parts(obj, box)
    for p in obj.data.polygons:
        p.use_smooth = True
    print(f"[guardian] {tris} triangles, top {box['top']:.2f}, bottom {box['bottom']:.2f}", flush=True)


def render_fallback(path: str, size: int = 512) -> str:
    """Render the guardian as Sidekick frames it, on a transparent background, to `path` (WebP)."""
    scene = bpy.context.scene
    made = []
    cam = bpy.data.objects.new("_fallback_cam", bpy.data.cameras.new("_fallback_cam"))
    cam.data.sensor_fit = "VERTICAL"
    cam.data.angle = math.radians(22)
    cam.location = (0.0, -3.6, 0.5)  # glTF (0, 0.5, 3.6) in Blender's Z-up
    cam.rotation_euler = (Vector((0, 0, 0.5)) - cam.location).to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(cam)
    made.append(cam)
    scene.camera = cam
    scene.render.film_transparent = True
    scene.render.resolution_x = scene.render.resolution_y = size
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "WEBP"
    scene.render.image_settings.quality = 88
    scene.render.image_settings.color_mode = "RGBA"
    scene.view_settings.view_transform = "Standard"  # Sidekick renders without tone mapping
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
    for obj in made:
        bpy.data.objects.remove(obj, do_unlink=True)
    return path
