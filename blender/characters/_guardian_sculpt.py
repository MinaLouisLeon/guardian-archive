"""The guardian mascot, version 3: built with Blender's own tools (cloth simulation, hair, baking)
instead of shapes written as maths. Reference: img-ref/guardian-mascot/images.jpg.

The leading underscore keeps `pnpm scenes` from exporting this file while it is in progress; at step 4
it replaces guardian.py.

Steps (each saved to blender/files/guardian_sculpt.blend and reviewed by the owner in Blender):
  1  hood and cloak: a loose hood of thin cloth dropped over a head-and-shoulders form and simulated
     until it drapes, sags and crumples; fine crinkles added on a high-detail copy; everything baked
     (normal map, ambient occlusion) onto a light mesh for the web
  2  the face   3  the strands and the rope   4  expressions, sway loop, export, site

Run headless (slow: simulation and baking), from the repo root:
    blender -b --factory-startup --python blender/characters/_guardian_sculpt.py -- step1
"""

import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
BLENDER_DIR = os.path.dirname(HERE)
if BLENDER_DIR not in sys.path:
    sys.path.insert(0, BLENDER_DIR)

from lib import shapes  # noqa: E402
from lib import textures as tx  # noqa: E402

OUT_BLEND = os.path.join(BLENDER_DIR, "files", "guardian_sculpt.blend")
COLLECTION = "guardian_sculpt"

# ---- The form under the cloth (bust coordinates: metres, front -Y, the head centred at z 0.5) ----
HEAD_C = Vector((0.0, 0.0, 0.5))
HEAD_R = (0.098, 0.108, 0.125)          # a little larger than the face will be: room under the cloth
BODY = [(0.33, -0.16), (0.33, 0.04), (0.3, 0.15), (0.22, 0.27), (0.13, 0.35), (0.07, 0.4), (0.0, 0.42)]
BODY_SQUASH = 0.58

# ---- The loose hood (before the simulation) ----
HOOD_TOP = 0.69                         # ~6 cm above the head: it falls and settles on it
HOOD_BOTTOM = -0.16
ROOM = 1.3                              # the hood is this much roomier than the form: the extra cloth folds
OPEN_ANGLE = math.radians(25)
OPEN_TOP, OPEN_BOTTOM = 0.585, 0.12     # the opening, before the brim falls over the brow
OPEN_P = 3.0
COLS, ROWS = 112, 92                    # ~1.3 cm: simulated at the web mesh's own resolution (no decimation)

# ---- Simulation ----
SIM_FRAMES = 120

# ---- Colours (sRGB) ----
CLOTH = (0.23, 0.27, 0.32)              # slate blue-grey
CLOTH_WET = (0.17, 0.2, 0.24)
UNDER = (0.02, 0.02, 0.025)


def _collection():
    col = bpy.data.collections.get(COLLECTION)
    if col is None:
        col = bpy.data.collections.new(COLLECTION)
        bpy.context.scene.collection.children.link(col)
    return col


def _obj(name, bm, mats=(), smooth=True):
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    _collection().objects.link(obj)
    for m in mats:
        mesh.materials.append(m)
    for p in mesh.polygons:
        p.use_smooth = smooth
    return obj


def _flat(name, color, roughness=0.9):
    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes["Principled BSDF"]
    lin = tuple(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in color)
    bsdf.inputs["Base Color"].default_value = (*lin, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    return mat


def _radius_at(profile, z):
    """profile [(r, z), …] in falling z order."""
    for (r0, z0), (r1, z1) in zip(profile, profile[1:]):
        if z1 <= z <= z0:
            t = (z0 - z) / (z0 - z1) if z0 != z1 else 0.0
            return r0 + (r1 - r0) * t
    return profile[-1][0]


# ---- Step 1: the form ----

def body_form():
    """Head, neck and shoulders: what the cloth falls onto (a collider; dark, it shows in the opening)."""
    bm = shapes.lathe(list(BODY), segments=48, squash=BODY_SQUASH)
    head = bmesh.new()
    bmesh.ops.create_uvsphere(head, u_segments=40, v_segments=28, radius=1.0,
                              matrix=Matrix.Translation(HEAD_C) @ Matrix.Diagonal((*HEAD_R, 1.0)))
    scratch = bpy.data.meshes.new("_head")
    head.to_mesh(scratch)
    head.free()
    bm.from_mesh(scratch)
    bpy.data.meshes.remove(scratch)
    obj = _obj("guardian_form", bm, [_flat("guardian_under", UNDER, 1.0)])
    col = obj.modifiers.new("collision", "COLLISION")
    obj.collision.thickness_outer = 0.004
    obj.collision.cloth_friction = 12.0  # wet cloth clings
    del col
    return obj


def _hood_profile():
    """The loose hood: the form's outline grown by ROOM, from just above the head down below the
    shoulders (falling z). Too big to sit smoothly: under gravity it settles and folds."""
    form = [(0.0, HOOD_TOP), (0.05, HOOD_TOP - 0.006), (0.085, 0.665), (0.1, 0.63), (0.108, 0.57),
            (0.108, 0.5), (0.1, 0.43), (0.11, 0.39), (0.15, 0.34), (0.22, 0.27), (0.29, 0.17),
            (0.33, 0.05), (0.34, HOOD_BOTTOM)]
    return [(r * ROOM if z < 0.66 else r * (1 + (ROOM - 1) * (HOOD_TOP - z) / 0.03), z) for r, z in form]


def _depth(z):
    return 1.08 if z > 0.38 else 0.7 + 0.38 * max(0.0, z / 0.38) ** 2


def _opening(x, y, z):
    th = math.atan2(y, x)
    d = (th + math.pi / 2 + math.pi) % math.tau - math.pi
    h = (OPEN_TOP - OPEN_BOTTOM) / 2
    return d / OPEN_ANGLE, (z - (OPEN_TOP + OPEN_BOTTOM) / 2) / h


def _onorm(a, b):
    return (abs(a) ** OPEN_P + abs(b) ** OPEN_P) ** (1.0 / OPEN_P)


def loose_hood(cols=COLS, rows=ROWS):
    """The hood before the simulation: a smooth, roomy shell with the face opening, a little extra cloth
    at the front of the brim (so it falls forward over the brow), and a pin group on the crown."""
    profile = _hood_profile()
    bm = bmesh.new()
    apex = bm.verts.new((0.0, 0.0, HOOD_TOP))
    grid = []
    for c in range(cols + 1):
        th = (c % cols) / cols * math.tau
        col = []
        for k in range(1, rows + 1):
            z = HOOD_TOP - (HOOD_TOP - HOOD_BOTTOM) * k / rows
            r = _radius_at(profile, z)
            x, y = r * math.cos(th), r * math.sin(th) * _depth(z)
            a, b = _opening(x, y, z)
            if y < 0 and b > 0:  # extra cloth over the brow, reaching forward
                brim = max(0.0, 1.0 - abs(_onorm(a, b) - 1.0) / 0.7) * b ** 2
                y -= 0.035 * brim
            col.append(bm.verts.new((x, y, z)))
        grid.append(col)
    for c in range(cols):
        a, b = grid[c], grid[c + 1]
        bm.faces.new((apex, b[0], a[0]))
        for k in range(rows - 1):
            bm.faces.new((a[k], b[k], b[k + 1], a[k + 1]))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    cut = []
    for f in bm.faces:
        p = f.calc_center_median()
        if p.y < 0 and _onorm(*_opening(p.x, p.y, p.z)) < 1.0:
            cut.append(f)
    bmesh.ops.delete(bm, geom=cut, context="FACES")
    for v in bm.verts:  # a smooth edge around the opening, not a staircase of faces
        if v.is_boundary and v.co.y < 0 and v.co.z > HOOD_BOTTOM + 0.01:
            a, b = _opening(v.co.x, v.co.y, v.co.z)
            k = _onorm(a, b)
            if k > 1e-6:
                a, b = a / k, b / k
                r = math.hypot(v.co.x, v.co.y / _depth(v.co.z))
                th = -math.pi / 2 + a * OPEN_ANGLE
                z = (OPEN_TOP + OPEN_BOTTOM) / 2 + b * (OPEN_TOP - OPEN_BOTTOM) / 2
                v.co.x, v.co.y, v.co.z = r * math.cos(th), r * math.sin(th) * _depth(z), z
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    obj = _obj("guardian_hood_sim", bm)
    # The wet brim catches on the brow: a soft pin along the top of the opening, strongest in the middle,
    # so the long back of the cloak cannot drag the hood off the head.
    pin = obj.vertex_groups.new(name="pin")
    for v in obj.data.vertices:
        if v.co.y >= 0:
            continue
        a, b = _opening(v.co.x, v.co.y, v.co.z)
        edge = max(0.0, 1.0 - abs(_onorm(a, b) - 1.0) / 0.3)
        top = max(0.0, (b - 0.55) / 0.45)
        w = edge * top
        if w > 0.01:
            pin.add([v.index], min(1.0, w * 1.5), "REPLACE")
    return obj


def simulate(hood, frames=SIM_FRAMES, quality=8):
    """Thin, damp, heavy-ish cloth: buckles easily (low compression and bending stiffness) so the extra
    cloth folds as it settles on the head and shoulders, and shrinks a little so it crinkles."""
    mod = hood.modifiers.new("cloth", "CLOTH")
    s = mod.settings
    s.quality = quality
    s.mass = 0.25
    s.air_damping = 1.0
    s.tension_stiffness = 15.0
    s.compression_stiffness = 0.5  # buckles instead of holding its round shape
    s.shear_stiffness = 1.0
    s.bending_stiffness = 0.01     # thin: folds and crinkles easily
    s.shrink_min = 0.08            # the cloth draws in: crumples everywhere
    if "pin" in hood.vertex_groups:
        s.vertex_group_mass = "pin"
        s.pin_stiffness = 0.4      # soft: the brim holds over the brow but can still sag
    c = mod.collision_settings
    c.use_collision = True
    c.distance_min = 0.003
    c.use_self_collision = True
    c.self_distance_min = 0.0025
    c.collision_quality = 3
    mod.point_cache.frame_start = 1
    mod.point_cache.frame_end = frames
    scene = bpy.context.scene
    scene.frame_start, scene.frame_end = 1, frames
    for f in range(1, frames + 1):
        scene.frame_set(f)
        if f % 10 == 0:
            print(f"[sculpt] cloth frame {f}/{frames}", flush=True)
    # Keep the settled shape as the mesh itself.
    bpy.context.view_layer.update()
    evaluated = hood.evaluated_get(bpy.context.evaluated_depsgraph_get())
    mesh = bpy.data.meshes.new_from_object(evaluated)
    old = hood.data
    hood.modifiers.clear()
    hood.data = mesh
    bpy.data.meshes.remove(old)
    mesh.name = "guardian_hood_draped"
    hood.name = "guardian_hood_draped"
    return hood


# ---- Step 1: detail and bake ----

def high_detail(draped):
    """A high-detail copy for baking: the same single surface (no thickness: a second skin made the bake
    rays hit the wrong side between close folds), subdivided, crinkles displaced into it."""
    high = draped.copy()
    high.data = draped.data.copy()
    high.name = "guardian_hood_high"
    _collection().objects.link(high)
    high.modifiers.new("subdivide", "SUBSURF").levels = 3
    for name, kind, size, strength in (("crinkle_big", "VORONOI", 0.04, 0.013),
                                       ("crinkle_fine", "VORONOI", 0.014, 0.005)):
        tex = bpy.data.textures.new(name, kind)
        tex.distance_metric = "DISTANCE"
        tex.color_mode = "INTENSITY"
        tex.noise_scale = size
        tex.noise_intensity = 1.0
        tex.weight_1, tex.weight_2 = -1.0, 1.0  # F2 - F1: sharp ridges along the cell edges
        disp = high.modifiers.new(name, "DISPLACE")
        disp.texture = tex
        disp.texture_coords = "GLOBAL"
        disp.strength = strength
        disp.mid_level = 0.3
    for p in high.data.polygons:
        p.use_smooth = True
    high.hide_render = False
    return high


def low_mesh(draped, ratio=1.0):
    """The web mesh: the draped shape itself (simulated at web resolution: decimating it made thin
    slivers that streaked the baked shadow), unwrapped."""
    low = draped.copy()
    low.data = draped.data.copy()
    low.name = "guardian_hood"
    _collection().objects.link(low)
    if ratio < 1.0:
        dec = low.modifiers.new("lighter", "DECIMATE")
        dec.ratio = ratio
    bpy.context.view_layer.update()
    evaluated = low.evaluated_get(bpy.context.evaluated_depsgraph_get())
    mesh = bpy.data.meshes.new_from_object(evaluated)
    low.modifiers.clear()
    low.data = mesh
    mesh.name = "guardian_hood"
    for p in mesh.polygons:
        p.use_smooth = True
    bpy.ops.object.select_all(action="DESELECT")
    low.select_set(True)
    bpy.context.view_layer.objects.active = low
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.006)
    bpy.ops.object.mode_set(mode="OBJECT")
    return low


def bake(low, high, size=2048):
    """Bake normal and ambient occlusion from the high-detail copy onto the web mesh (Cycles)."""
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 48
    scene.cycles.device = "CPU"
    images = {}
    mat = bpy.data.materials.new("guardian_hood_bake")
    mat.use_nodes = True
    low.data.materials.clear()
    low.data.materials.append(mat)
    nt = mat.node_tree
    world = scene.world or bpy.data.worlds.new("World")
    scene.world = world
    world.light_settings.distance = 0.08  # occlusion reaches across a fold, not the whole figure
    for kind in ("NORMAL", "AO"):
        img = bpy.data.images.new(f"bake_hood_{kind.lower()}", size, size, alpha=False, float_buffer=False)
        if kind == "NORMAL":
            img.colorspace_settings.name = "Non-Color"
        node = nt.nodes.new("ShaderNodeTexImage")
        node.image = img
        for n in nt.nodes:
            n.select = False
        node.select = True
        nt.nodes.active = node
        bpy.ops.object.select_all(action="DESELECT")
        low.select_set(True)
        bpy.context.view_layer.objects.active = low
        print(f"[sculpt] baking {kind} …", flush=True)
        if kind == "NORMAL":  # the crinkles, from the high-detail copy of the same surface
            high.hide_render = False
            high.select_set(True)
            bpy.ops.object.bake(type="NORMAL", use_selected_to_active=True, cage_extrusion=0.008,
                                max_ray_distance=0.016, margin=8, normal_space="TANGENT")
        else:  # the folds' own shadow, on the web mesh itself (with the body under it)
            high.hide_render = True
            bpy.ops.object.bake(type="AO", margin=8)
        images[kind] = img
        nt.nodes.remove(node)
    return images


def hood_material(low, images, size=1024):
    """The web material: colour = slate darkened by the baked occlusion, wetter in the creases; the baked
    normal map carries the crinkles. Images are downsized and packed."""
    ao = np.array(images["AO"].pixels[:]).reshape(images["AO"].size[1], images["AO"].size[0], 4)[..., 0]
    k = ao.shape[0] // size
    ao = ao.reshape(size, k, size, k).mean(axis=(1, 3))
    rgb = tx.fill(size, CLOTH) * (0.9 + 0.2 * tx.fbm(size, 501, octaves=4, base=6)[..., None])
    rgb = tx.mix(rgb, CLOTH_WET, np.clip((0.75 - ao) * 1.6, 0, 1))  # wet and dark in the creases
    rgb = rgb * (0.35 + 0.65 * ao[..., None])                      # baked shadow: moody under flat light
    color = tx.image("tex_hood_color", rgb)
    images["NORMAL"].scale(size, size)
    images["NORMAL"].pack()
    mat = tx.textured("guardian_hood", color, roughness=0.42)
    nt = mat.node_tree
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = images["NORMAL"]
    nm = nt.nodes.new("ShaderNodeNormalMap")
    nt.links.new(tex.outputs["Color"], nm.inputs["Color"])
    nt.links.new(nm.outputs["Normal"], nt.nodes["Principled BSDF"].inputs["Normal"])
    low.data.materials.clear()
    low.data.materials.append(mat)
    return mat


def draft(cols=70, rows=56, frames=90, quality=5):
    """A quick, low-resolution run to tune the drape in the open Blender session."""
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    body_form()
    hood = loose_hood(cols, rows)
    return simulate(hood, frames, quality)


def step1(rebake=False):
    """rebake: keep the simulated hood already saved in OUT_BLEND and redo only the detail and bakes."""
    if rebake:
        bpy.ops.wm.open_mainfile(filepath=OUT_BLEND)
        for name in ("guardian_hood", "guardian_hood_high"):
            o = bpy.data.objects.get(name)
            if o:
                bpy.data.objects.remove(o, do_unlink=True)
        for img in [i for i in bpy.data.images if i.name.startswith(("bake_hood", "tex_hood"))]:
            bpy.data.images.remove(img)
        hood = bpy.data.objects["guardian_hood_draped"]
        hood.hide_set(False)
        hood.hide_render = False  # its copies (high, web) must render for the bake
        form = bpy.data.objects["guardian_form"]
    else:
        for o in list(bpy.data.objects):
            bpy.data.objects.remove(o, do_unlink=True)
        form = body_form()
        hood = loose_hood()
        simulate(hood)
    high = high_detail(hood)
    low = low_mesh(hood)
    images = bake(low, high)
    hood_material(low, images)
    # Keep the draped sim mesh and the high copy, hidden, for later steps; show the web mesh on the form.
    for o in (hood, high):
        o.hide_set(True)
        o.hide_render = True
    print(f"[sculpt] hood: {len(low.data.polygons)} faces (web), {len(hood.data.vertices)} sim vertices", flush=True)
    del form
    bpy.ops.wm.save_as_mainfile(filepath=OUT_BLEND)
    print(f"[sculpt] saved {OUT_BLEND}", flush=True)


# ---- Step 2: the face ----

SKIN = (0.12, 0.108, 0.1)               # very dark grey-brown
SKIN_DARK = (0.035, 0.031, 0.03)        # in the hollows
SKIN_GREY = (0.27, 0.26, 0.25)          # dried, muddy patches on the raised forms
SCLERA = (0.6, 0.6, 0.57)
IRIS = (0.4, 0.42, 0.43)
EYE_X, EYE_Z = 0.034, 0.512
EYE_R = 0.0115                          # eyeball radius


def _bump(x, z, cx, cz, rx, rz):
    return math.exp(-(((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2))


def face_relief(x, z):
    """The face's forms, in metres outwards from the head's oval: brow, sockets, nose, cheeks, mouth, chin."""
    d = 0.0
    d += 0.012 * _bump(x, z, 0.0, 0.548, 0.075, 0.012)                        # heavy brow ridge
    d += 0.005 * (_bump(x, z, 0.036, 0.538, 0.02, 0.008) + _bump(x, z, -0.036, 0.538, 0.02, 0.008))
    d -= 0.003 * _bump(x, z, 0.0, 0.536, 0.008, 0.008)                       # between the brows
    for sx in (1, -1):
        d -= 0.017 * _bump(x, z, sx * EYE_X, EYE_Z, 0.021, 0.015)            # deep sockets
        d -= 0.004 * _bump(x, z, sx * EYE_X, EYE_Z - 0.019, 0.02, 0.008)     # dark hollows under the eyes
        d += 0.009 * _bump(x, z, sx * 0.056, 0.49, 0.02, 0.014)              # cheekbones
        d -= 0.007 * _bump(x, z, sx * 0.047, 0.455, 0.017, 0.022)            # hollow cheeks
        d += 0.007 * _bump(x, z, sx * 0.013, 0.463, 0.008, 0.007)            # nostril wings
        d -= 0.003 * _bump(x, z, sx * 0.02, 0.447, 0.006, 0.012)             # lines beside the mouth
    d += 0.011 * _bump(x, z, 0.0, 0.508, 0.008, 0.02)                         # bridge of the nose
    d += 0.02 * _bump(x, z, 0.0, 0.48, 0.011, 0.02)                           # the nose
    d += 0.008 * _bump(x, z, 0.0, 0.464, 0.012, 0.008)                        # nose tip
    d += 0.006 * _bump(x, z, 0.0, 0.433, 0.021, 0.006)                        # lips
    d -= 0.003 * _bump(x, z, 0.0, 0.4365, 0.019, 0.0016)                      # the mouth's line
    d += 0.01 * _bump(x, z, 0.0, 0.404, 0.018, 0.014)                         # chin
    return d


RELIEF = 1.35  # how strongly the forms are pushed out


def face_front(x, z):
    """y of the face's surface at (x, z) (front, -Y)."""
    rx, ry, rz = HEAD_R
    k = 1.0 - (x / rx) ** 2 - ((z - HEAD_C.z) / rz) ** 2
    return -ry * 0.96 * math.sqrt(max(0.0, k)) - RELIEF * face_relief(x, z)


def face_mesh():
    """A dense head: the oval, flatter at the front, the jaw narrower, the relief pushed out."""
    bm = bmesh.new()
    bm.loops.layers.uv.new("UVMap")
    bmesh.ops.create_uvsphere(bm, u_segments=96, v_segments=72, radius=1.0, calc_uvs=True)
    for v in bm.verts:
        x, y, z = v.co.x * HEAD_R[0], v.co.y * HEAD_R[1], v.co.z * HEAD_R[2] + HEAD_C.z
        if z < 0.46:  # a narrower jaw
            x *= 1.0 - 0.18 * min(1.0, (0.46 - z) / 0.08)
        if y < 0:
            front = min(1.0, -y / HEAD_R[1] * 1.6)
            y = y * (1.0 - 0.04 * front) - RELIEF * face_relief(x, z) * front
        v.co = Vector((x, y, z))
    return _obj("guardian_face", bm)


def _eye_texture(size=256):
    """Sclera, a grey iris and a dark pupil, around the front pole (v = 1 on a UV sphere)."""
    u, v = tx.grid_uv(size)
    d = (1.0 - v) * 2.0  # 0 at the front pole
    rgb = tx.fill(size, SCLERA) * (0.9 + 0.1 * tx.fbm(size, 601, octaves=3, base=8)[..., None])
    rgb = tx.mix(rgb, (0.45, 0.4, 0.38), np.clip((d - 0.55) * 3, 0, 1) * 0.5)        # darker, veined edges
    iris = np.clip((0.21 - d) * 60, 0, 1)
    rgb = tx.mix(rgb, IRIS, iris)
    rgb = tx.mix(rgb, (0.25, 0.27, 0.28), np.clip((0.21 - d) * 60, 0, 1) * np.clip((d - 0.17) * 60, 0, 1))  # limbal ring
    rgb = tx.mix(rgb, (0.03, 0.03, 0.035), np.clip((0.085 - d) * 80, 0, 1))          # pupil
    return tx.image("tex_eye", rgb)


def eyes(head_mat_skin):
    """Eyeballs (origin at the centre: Sidekick's gaze turns them inside the sockets) and half-closed lids
    (they stay put while the eyes move, and will blink in step 4)."""
    eye_mat = tx.textured("guardian_eye", _eye_texture(), roughness=0.08)  # wet
    made = []
    for name, side in (("Eye_L", 1), ("Eye_R", -1)):
        socket = face_front(side * EYE_X, EYE_Z)
        centre = Vector((side * EYE_X, socket + EYE_R * 0.55, EYE_Z))
        bm = bmesh.new()
        bm.loops.layers.uv.new("UVMap")
        bmesh.ops.create_uvsphere(bm, u_segments=24, v_segments=16, radius=EYE_R, calc_uvs=True,
                                  matrix=Matrix.Rotation(math.pi / 2, 4, "X"))  # the front pole looks along -Y
        eye = _obj(name, bm, [eye_mat])
        eye.location = centre
        made.append(eye)
        for lid, upper in (("upper", True), ("lower", False)):
            made.append(_lid(f"guardian_lid_{lid}_{'L' if side > 0 else 'R'}", centre, upper, head_mat_skin))
    return made


def _lid(name, centre, upper, mat):
    """A lid: a shell just over the eyeball, from its edge (an arc across the eye) to beyond the socket."""
    r = EYE_R + 0.0012
    bm = bmesh.new()
    cols, rows = 18, 8
    grid = []
    for c in range(cols + 1):
        phi = -1.25 + 2.5 * c / cols  # across the eye, radians from straight ahead
        if upper:  # half-closed: the edge sits low, highest over the iris
            edge = 0.1 * math.cos(phi * 1.15) - 0.06
            span = (edge, 1.15)
        else:
            edge = -0.32 * math.cos(phi * 1.15) + 0.06
            span = (-1.1, edge)
        col = []
        for k in range(rows + 1):
            psi = span[0] + (span[1] - span[0]) * k / rows if upper else span[0] + (span[1] - span[0]) * k / rows
            d = Vector((math.sin(phi) * math.cos(psi), -math.cos(phi) * math.cos(psi), math.sin(psi)))
            col.append(bm.verts.new(centre + d * r))
        grid.append(col)
    for c in range(cols):
        for k in range(rows):
            bm.faces.new((grid[c][k], grid[c + 1][k], grid[c + 1][k + 1], grid[c][k + 1]))
    obj = _obj(name, bm, [mat])
    sol = obj.modifiers.new("thickness", "SOLIDIFY")
    sol.thickness = 0.0016
    sol.offset = 1.0
    return obj


def _bake_pair(low, high, prefix, size=2048, ray=0.012):
    """Normal map from the high-detail copy, ambient occlusion on the web mesh itself (with what is
    around it). Returns {kind: image}."""
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 64
    scene.cycles.device = "CPU"
    world = scene.world or bpy.data.worlds.new("World")
    scene.world = world
    world.light_settings.distance = 0.06
    mat = bpy.data.materials.new(f"{prefix}_bake")
    mat.use_nodes = True
    low.data.materials.clear()
    low.data.materials.append(mat)
    nt = mat.node_tree
    images = {}
    for kind in ("NORMAL", "AO"):
        img = bpy.data.images.new(f"bake_{prefix}_{kind.lower()}", size, size, alpha=False)
        if kind == "NORMAL":
            img.colorspace_settings.name = "Non-Color"
        node = nt.nodes.new("ShaderNodeTexImage")
        node.image = img
        for n in nt.nodes:
            n.select = False
        node.select = True
        nt.nodes.active = node
        bpy.ops.object.select_all(action="DESELECT")
        low.select_set(True)
        bpy.context.view_layer.objects.active = low
        print(f"[sculpt] baking {prefix} {kind} …", flush=True)
        if kind == "NORMAL":
            high.hide_render = False
            high.select_set(True)
            bpy.ops.object.bake(type="NORMAL", use_selected_to_active=True, cage_extrusion=ray * 0.6,
                                max_ray_distance=ray, margin=8, normal_space="TANGENT")
        else:
            high.hide_render = True
            bpy.ops.object.bake(type="AO", margin=8)
        images[kind] = img
        nt.nodes.remove(node)
    return images


def _downsize(img, size):
    a = np.array(img.pixels[:]).reshape(img.size[1], img.size[0], 4)[..., :3]
    k = a.shape[0] // size
    return a.reshape(size, k, size, k, 3).mean(axis=(1, 3))


def face_detail_and_bake(face):
    """Skin: wrinkles and pores displaced into a high copy and baked; the brim's shadow baked in."""
    high = face.copy()
    high.data = face.data.copy()
    high.name = "guardian_face_high"
    _collection().objects.link(high)
    high.modifiers.new("subdivide", "SUBSURF").levels = 2
    for name, kind, size, strength in (("skin_wrinkle", "VORONOI", 0.011, 0.0022),
                                       ("skin_pores", "CLOUDS", 0.0022, 0.0008),
                                       ("skin_rough", "CLOUDS", 0.007, 0.002)):
        tex = bpy.data.textures.new(name, kind)
        tex.noise_scale = size
        if kind == "VORONOI":
            tex.weight_1, tex.weight_2 = -1.0, 1.0
        disp = high.modifiers.new(name, "DISPLACE")
        disp.texture = tex
        disp.texture_coords = "GLOBAL"
        disp.strength = strength
    images = _bake_pair(face, high, "face", size=2048, ray=0.008)
    size = 1024
    ao = _downsize(images["AO"], size)[..., 0]
    rgb = tx.fill(size, SKIN) * (0.7 + 0.6 * tx.fbm(size, 611, octaves=5, base=10)[..., None])
    mud = tx.fbm(size, 612, octaves=6, base=12)
    raised = np.clip((ao - 0.82) * 6.0, 0, 1)                                   # open, raised forms
    rgb = tx.mix(rgb, SKIN_GREY, np.clip((mud - 0.45) * 2.2, 0, 1) * (0.35 + 0.65 * raised))
    rgb = tx.mix(rgb, SKIN_DARK, np.clip((0.75 - ao) * 2.0, 0, 1))
    rgb = rgb * (0.45 + 0.55 * ao[..., None])
    color = tx.image("tex_face_color", rgb)
    images["NORMAL"].scale(size, size)
    images["NORMAL"].pack()
    mat = tx.textured("guardian_face", color, roughness=0.62)  # rough, matte skin
    nt = mat.node_tree
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = images["NORMAL"]
    nm = nt.nodes.new("ShaderNodeNormalMap")
    nm.inputs["Strength"].default_value = 1.5
    nt.links.new(tex.outputs["Color"], nm.inputs["Color"])
    nt.links.new(nm.outputs["Normal"], nt.nodes["Principled BSDF"].inputs["Normal"])
    face.data.materials.clear()
    face.data.materials.append(mat)
    high.hide_set(True)
    high.hide_render = True
    return mat


def step2():
    bpy.ops.wm.open_mainfile(filepath=OUT_BLEND)
    for name in [o.name for o in bpy.data.objects
                 if o.name.startswith(("guardian_face", "Eye_", "guardian_lid", "guardian_neck"))]:
        bpy.data.objects.remove(bpy.data.objects[name], do_unlink=True)
    # The form keeps only the body: the face replaces its head.
    form = bpy.data.objects["guardian_form"]
    bm = bmesh.new()
    bm.from_mesh(form.data)
    head = [v for v in bm.verts if (v.co - HEAD_C).length < max(HEAD_R) * 1.05 and v.co.z > 0.39]
    bmesh.ops.delete(bm, geom=head, context="VERTS")
    bm.to_mesh(form.data)
    bm.free()
    form.modifiers.clear()
    face = face_mesh()
    lid_mat = _flat("guardian_lid", (0.06, 0.052, 0.05), 0.4)
    # The neck, from inside the body up into the jaw (the face replaced the form's head).
    neck = shapes.lathe([(0.075, 0.3), (0.058, 0.36), (0.052, 0.41), (0.055, 0.45), (0.0, 0.46)],
                        segments=32, squash=0.95)
    _obj("guardian_neck", neck, [_flat("guardian_neck", (0.05, 0.045, 0.043), 0.6)])
    parts = eyes(lid_mat)
    face_detail_and_bake(face)
    for o in parts:
        if o.modifiers:
            bpy.context.view_layer.objects.active = o
            for m in list(o.modifiers):
                bpy.ops.object.modifier_apply(modifier=m.name)
    print(f"[sculpt] face: {len(face.data.polygons)} faces", flush=True)
    bpy.ops.wm.save_as_mainfile(filepath=OUT_BLEND)
    print(f"[sculpt] saved {OUT_BLEND}", flush=True)


# ---- Step 3: the strands and the rope ----

STRAND_TEX = os.path.join(BLENDER_DIR, "files", "guardian_strands_atlas.png")


def _render_strand_atlas(path, curves_count=340, seed=701):
    """Render real hair curves (clumped, wavy, wet) with Cycles into a strand texture with transparency.
    The atlas is 1 wide x 2 tall (Blender units), four clumpy columns side by side."""
    scene = bpy.data.scenes.new("strand_atlas")
    rng = np.random.default_rng(seed)
    curves = bpy.data.hair_curves.new("strand_curves")
    steps = 40
    curves.add_curves([steps] * curves_count)
    pos = np.zeros((curves_count * steps, 3))
    rad = np.zeros(curves_count * steps)
    columns = 4
    for i in range(curves_count):
        col = i % columns
        cx = -0.5 + (col + 0.5) / columns
        x0 = cx + rng.normal(0, 0.07)
        clumps = [cx + o for o in (-0.07, -0.025, 0.02, 0.065)]
        c = min(clumps, key=lambda q: abs(q - x0)) + rng.normal(0, 0.006)
        start = rng.uniform(0.0, 0.16)  # ragged tops: not every strand starts at the root line
        length = rng.uniform(1.3, 1.95 - start) if rng.random() < 0.8 else rng.uniform(0.7, 1.3)
        phase, wave = rng.uniform(0, math.tau), rng.uniform(0.003, 0.009)
        r0 = rng.uniform(0.003, 0.0058) * (1.8 if rng.random() < 0.1 else 1.0)  # thick, matted
        for k in range(steps):
            t = k / (steps - 1)
            pull = min(1.0, t * 3.0) ** 0.6
            x = x0 + (c - x0) * pull * 0.95 + wave * math.sin(t * 14 + phase)  # wet: stuck in clumps
            x += (x0 - c) * 0.25 * max(0.0, t - 0.82) * 5  # the ends split apart
            j = i * steps + k
            pos[j] = (x, rng.normal(0, 0.003), 1.0 - start - length * t)
            rad[j] = r0 * (1.0 - 0.8 * t ** 1.5)
    curves.attributes["position"].data.foreach_set("vector", pos.ravel())
    if "radius" not in curves.attributes:
        curves.attributes.new("radius", "FLOAT", "POINT")
    curves.attributes["radius"].data.foreach_set("value", rad)
    obj = bpy.data.objects.new("strand_curves", curves)
    scene.collection.objects.link(obj)
    mat = bpy.data.materials.new("strand_wet")
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (0.018, 0.016, 0.016, 1)
    bsdf.inputs["Roughness"].default_value = 0.22  # wet sheen
    curves.materials.append(mat)
    cam = bpy.data.objects.new("atlas_cam", bpy.data.cameras.new("atlas_cam"))
    cam.data.type = "ORTHO"
    cam.data.ortho_scale = 2.0
    cam.data.sensor_fit = "VERTICAL"
    cam.location = (0, -3, 0)
    cam.rotation_euler = (math.pi / 2, 0, 0)
    scene.collection.objects.link(cam)
    scene.camera = cam
    for name, loc, energy in (("atlas_key", (0.8, -2.0, 1.4), 110), ("atlas_fill", (-1.2, -2.0, -0.5), 25)):
        light = bpy.data.lights.new(name, "AREA")
        light.energy = energy
        light.size = 1.5
        lo = bpy.data.objects.new(name, light)
        lo.location = loc
        lo.rotation_euler = (Vector((0, 0, 0)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        scene.collection.objects.link(lo)
    world = bpy.data.worlds.new("atlas_world")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.4
    scene.world = world
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 48
    scene.cycles.device = "CPU"
    scene.render.film_transparent = True
    scene.render.resolution_x, scene.render.resolution_y = 1024, 2048
    scene.view_settings.view_transform = "Standard"
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.filepath = path
    print("[sculpt] rendering the strand atlas …", flush=True)
    with bpy.context.temp_override(scene=scene):
        bpy.ops.render.render(write_still=True, scene=scene.name)
    keep = bpy.context.window.scene if bpy.context.window else None
    del keep
    for o in list(scene.collection.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    bpy.data.scenes.remove(scene)
    return path


def _body_front(z):
    """y of the front of the chest (the form's body); above the body (the head) it sets no limit."""
    if z >= BODY[-1][1]:
        return 0.0
    return -_radius_at(list(reversed(BODY)), z) * BODY_SQUASH


def _hang(x, z, gap, root_z):
    """Where hanging hair lies: it falls straight down from the most forward point of the face above it
    (the chin), until the chest comes further forward. (Following the face back to the neck made the
    strands jump backwards under the chin, a horizontal shelf.)"""
    above = min(face_front(x, zz) for zz in np.linspace(max(z, 0.37), max(root_z, z, 0.37), 10))  # up to its own root
    return min(above, _body_front(z)) - gap


def strand_cards(seed=711):
    """Hair cards in three layers, rooted under the eyes, hanging over the mouth and down the chest."""
    rng = np.random.default_rng(seed)
    src = bpy.data.images.load(STRAND_TEX, check_existing=False)
    w, h = src.size
    px = np.array(src.pixels[:]).reshape(h, w, 4)
    bpy.data.images.remove(src)
    rgb = px[..., :3] ** 1.5 * 0.42  # wet black; only soft highlights stay
    v = (np.arange(h)[:, None] + 0.5) / h  # 1 at the top (the roots)
    ragged = tx._resize(np.random.default_rng(seed + 1).random((4, 64)), h, w)
    top = np.clip(((1.0 - v) - 0.015 - 0.07 * ragged) / 0.035, 0, 1)  # the card's top fades unevenly
    alpha = px[..., 3] * top
    img = bpy.data.images.new("tex_strands", w, h, alpha=True)
    img.pixels.foreach_set(np.concatenate([rgb, alpha[..., None]], axis=2).astype(np.float32).ravel())
    img.pack()
    mat = bpy.data.materials.new("guardian_strands")
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes["Principled BSDF"]
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = img
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    cut = nt.nodes.new("ShaderNodeMath")  # alpha clip: exports as glTF alphaMode MASK
    cut.operation = "ROUND"
    nt.links.new(tex.outputs["Alpha"], cut.inputs[0])
    nt.links.new(cut.outputs[0], bsdf.inputs["Alpha"])
    bsdf.inputs["Roughness"].default_value = 0.5
    if hasattr(mat, "surface_render_method"):
        mat.surface_render_method = "DITHERED"
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    layers = ((14, 0.012, 0.004), (12, 0.022, 0.007), (9, 0.034, 0.011))  # cards, gap from skin, extra lift
    for count, gap, lift in layers:
        for i in range(count):
            x_mid = -0.046 + 0.092 * (i + rng.uniform(0.15, 0.85)) / count  # within the face: wider cards stuck out sideways
            width = rng.uniform(0.018, 0.027)
            z0 = (rng.uniform(0.448, 0.496) if abs(x_mid) > 0.016 else rng.uniform(0.432, 0.458))
            length = rng.uniform(0.36, 0.62)
            u0 = rng.integers(0, 4) / 4.0 + rng.uniform(0.0, 0.05)
            spread = rng.uniform(1.25, 1.9)  # widening over the chest
            rows = 14
            grid = []
            for c in range(3):  # three columns across the card, so it curves around the face and chest
                col = []
                for k in range(rows + 1):
                    t = k / rows
                    z = z0 - length * t
                    x = (x_mid + (c - 1) * width / 2) * (1.0 + (spread - 1.0) * t)
                    # Out of the skin at the root, lifting away only as it falls (floating roots looked like a comb).
                    y = _hang(x, z, 0.002 + (gap - 0.002) * min(1.0, t / 0.25) + lift * t, z0)
                    col.append((bm.verts.new((x, y, z)), (u0 + c * 0.1, 1.0 - t)))
                grid.append(col)
            for c in range(2):
                for k in range(rows):
                    f = bm.faces.new((grid[c][k][0], grid[c + 1][k][0], grid[c + 1][k + 1][0], grid[c][k + 1][0]))
                    for loop, t in zip(f.loops, (grid[c][k][1], grid[c + 1][k][1], grid[c + 1][k + 1][1], grid[c][k + 1][1])):
                        loop[uv].uv = t
    return _obj("guardian_strands", bm, [mat])


def strand_tubes(count=46, seed=721):
    """A few solid wet strands in front of the cards: they catch the light and give depth."""
    rng = np.random.default_rng(seed)
    bm = bmesh.new()
    for _ in range(count):
        x0 = rng.uniform(-0.055, 0.055)
        z0 = rng.uniform(0.44, 0.49) if abs(x0) > 0.016 else rng.uniform(0.43, 0.455)
        length = rng.uniform(0.25, 0.55)
        gap = rng.uniform(0.03, 0.045)
        phase = rng.uniform(0, math.tau)
        pts = []
        for k in range(13):
            t = k / 12
            z = z0 - length * t
            x = x0 * (1.0 + 0.3 * t) + 0.004 * math.sin(t * 9 + phase)
            pts.append(Vector((x, _hang(x, z, 0.002 + (gap - 0.002) * min(1.0, t / 0.3), z0), z)))
        shapes.tube(pts, rng.uniform(0.0018, 0.0032), segments=4, bm=bm, taper=lambda t: 1.0 - 0.75 * t)
    return _obj("guardian_strand_tubes", bm, [_flat("guardian_strand_wet", (0.02, 0.019, 0.02), 0.25)])


def _rope_texture(size=512):
    """Twisted fibres along the rope's strands: diagonal grooves, frayed hairs, worn grey-brown."""
    u, v = tx.grid_uv(size)
    fib = np.sin((u * 40 + v * 160) * math.pi) * 0.5 + 0.5
    n = tx.fbm(size, 731, octaves=5, base=12)
    rgb = tx.fill(size, (0.27, 0.23, 0.18)) * (0.65 + 0.35 * fib[..., None]) * (0.75 + 0.4 * n[..., None])
    return tx.image("tex_rope", rgb)


def rope():
    """A thick three-strand braided rope hanging down the chest on the viewer's right (+X)."""
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    steps, sides = 90, 8
    top, length, x_c = 0.33, 0.5, 0.088
    for s_ in range(3):
        pts = []
        for k in range(steps + 1):
            t = k / steps
            z = top - t * length
            ang = t * 38.0 + s_ * math.tau / 3
            y = _body_front(z) - 0.03
            pts.append(Vector((x_c + 0.0085 * math.cos(ang), y + 0.0085 * math.sin(ang), z)))
        n0 = len(bm.faces)
        shapes.tube(pts, 0.0095, segments=sides, bm=bm)
        del n0
    for f in bm.faces:
        for loop in f.loops:
            co = loop.vert.co
            loop[uv].uv = (math.atan2(co.y, co.x - x_c) / math.tau * 3, (top - co.z) * 6)
    mat = tx.textured("guardian_rope", _rope_texture(), roughness=0.85)
    return _obj("guardian_rope", bm, [mat])


def step3():
    if not os.path.exists(STRAND_TEX) or "--atlas" in sys.argv:
        _render_strand_atlas(STRAND_TEX)
    bpy.ops.wm.open_mainfile(filepath=OUT_BLEND)
    for name in [o.name for o in bpy.data.objects if o.name.startswith(("guardian_strand", "guardian_rope"))]:
        bpy.data.objects.remove(bpy.data.objects[name], do_unlink=True)
    cards = strand_cards()
    tubes = strand_tubes()
    r = rope()
    print(f"[sculpt] strands: {len(cards.data.polygons)} card faces, {len(tubes.data.polygons)} tube faces; "
          f"rope: {len(r.data.polygons)} faces", flush=True)
    bpy.ops.wm.save_as_mainfile(filepath=OUT_BLEND)
    print(f"[sculpt] saved {OUT_BLEND}", flush=True)


if __name__ == "__main__":
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    if "step1" in argv:
        step1(rebake="--rebake" in argv)
    if "step2" in argv:
        step2()
    if "step3" in argv:
        step3()
