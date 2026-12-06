"""Hellenistic antiquities of the kind found in the Shatby necropolis (docs/03-memories-detailed.md,
memory 1 sources): Hadra hydriai (ash jars), terracotta figurines, painted gravestones, coins, glass
and pottery. Shapes follow the general type, not a specific museum piece.

Each builder makes one object at the origin (standing on z = 0, front facing -Y) and returns it;
callers place it with `place()`. Textures come from lib/textures.py, so they survive glTF export.
"""

import math

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

from lib import materials, shapes
from lib import textures as tx

SIZE = 512

# sRGB colours
CLAY_LIGHT = (0.80, 0.62, 0.45)   # Hadra ware: pale, slipped clay
CLAY_RED = (0.66, 0.36, 0.22)     # common terracotta
PAINT_DARK = (0.22, 0.13, 0.08)   # dark brown painted decoration
LIMESTONE = (0.83, 0.79, 0.69)
FELT = (0.05, 0.015, 0.015)
CARD = (0.93, 0.89, 0.78)


# ---- Textures (made once per run, cached by name) ----

def _clay(seed, base, wear=(0.9, 0.82, 0.7)):
    u, v = tx.grid_uv(SIZE)
    grain = tx.fbm(SIZE, seed, octaves=6, base=8)
    blotch = tx.fbm(SIZE, seed + 1, octaves=4, base=3)
    rgb = tx.fill(SIZE, base) * (0.88 + 0.2 * grain[..., None])
    rgb = tx.mix(rgb, wear, (blotch - 0.72) * 3.0)  # worn, lighter patches
    speck = tx.fbm(SIZE, seed + 2, octaves=2, base=64)
    rgb = tx.mix(rgb, (0.3, 0.2, 0.14), (speck - 0.9) * 6.0)  # grit
    return rgb, u, v


def _hydria_image():
    """Pale clay with dark painted bands and a laurel wreath on the shoulder (Hadra style)."""
    rgb, u, v = _clay(11, CLAY_LIGHT)
    paint = np.zeros_like(u)
    for v0, v1 in ((0.035, 0.05), (0.42, 0.435), (0.6, 0.615), (0.78, 0.8), (0.955, 1.0)):
        paint = np.maximum(paint, tx.band(v, v0, v1))
    vc = 0.69  # the wreath: a stem with leaves pointing both ways
    paint = np.maximum(paint, tx.band(v, vc - 0.003, vc + 0.003))
    for k in range(28):
        cu = k / 28
        for side in (-1, 1):
            paint = np.maximum(paint, tx.ellipse(u, v, cu + 0.01, vc + side * 0.026, 0.02, 0.012, angle=side * 0.5))
    for k in range(12):  # small dots under the belly band
        paint = np.maximum(paint, tx.ellipse(u, v, k / 12, 0.39, 0.006, 0.006))
    fade = tx.fbm(SIZE, 13, octaves=4, base=6)
    paint *= np.clip(0.35 + fade * 0.9, 0, 1)  # faded and chipped
    return tx.image("tex_hydria", tx.mix(rgb, PAINT_DARK, paint))


def _terracotta_image():
    rgb, _, _ = _clay(21, CLAY_RED, wear=(0.78, 0.6, 0.45))
    return tx.image("tex_terracotta", rgb)


def _figurine_image():
    """Terracotta with remains of white slip and faded pink and blue paint."""
    rgb, u, v = _clay(31, (0.7, 0.45, 0.32))
    slip = tx.fbm(SIZE, 32, octaves=5, base=5)
    rgb = tx.mix(rgb, (0.9, 0.86, 0.8), (slip - 0.45) * 2.5)
    rgb = tx.mix(rgb, (0.82, 0.55, 0.55), tx.band(v, 0.25, 0.75) * np.clip((slip - 0.7) * 3, 0, 1))
    rgb = tx.mix(rgb, (0.5, 0.6, 0.72), tx.band(v, 0.75, 0.88) * np.clip((slip - 0.6) * 3, 0, 1))
    return tx.image("tex_figurine", rgb)


def _stone_image():
    u, v = tx.grid_uv(SIZE)
    n = tx.fbm(SIZE, 41, octaves=6, base=6)
    pits = tx.fbm(SIZE, 42, octaves=2, base=48)
    rgb = tx.fill(SIZE, LIMESTONE) * (0.86 + 0.18 * n[..., None])
    return tx.image("tex_limestone", tx.mix(rgb, (0.55, 0.5, 0.42), (pits - 0.86) * 5))


def _stele_paint_image():
    """The painted panel of a gravestone: a niche, a seated and a standing figure, faded."""
    u, v = tx.grid_uv(SIZE)
    rgb = tx.fill(SIZE, (0.84, 0.77, 0.62)) * (0.9 + 0.15 * tx.fbm(SIZE, 51)[..., None])
    red, blue, dark = (0.62, 0.25, 0.18), (0.32, 0.42, 0.55), (0.3, 0.22, 0.16)
    frame = np.maximum(tx.band(u, 0.06, 0.1), tx.band(u, 0.9, 0.94)) * tx.band(v, 0.05, 0.85)
    frame = np.maximum(frame, tx.band(v, 0.82, 0.86) * tx.band(u, 0.04, 0.96))
    rgb = tx.mix(rgb, red, frame)
    sky = tx.band(u, 0.1, 0.9) * tx.band(v, 0.06, 0.82)
    rgb = tx.mix(rgb, (0.7, 0.68, 0.6), sky * 0.5)
    seated = np.maximum.reduce([
        tx.ellipse(u, v, 0.33, 0.62, 0.03, 0.035, wrap=False),          # head
        tx.ellipse(u, v, 0.33, 0.47, 0.05, 0.12, wrap=False),           # draped upper body
        tx.ellipse(u, v, 0.4, 0.33, 0.1, 0.04, wrap=False, angle=-0.1),  # lap
        tx.ellipse(u, v, 0.47, 0.2, 0.03, 0.11, wrap=False),            # legs to the floor
    ])
    standing = np.maximum.reduce([
        tx.ellipse(u, v, 0.66, 0.7, 0.028, 0.034, wrap=False),
        tx.ellipse(u, v, 0.66, 0.53, 0.05, 0.13, wrap=False),
        tx.ellipse(u, v, 0.665, 0.28, 0.045, 0.17, wrap=False),
        tx.ellipse(u, v, 0.58, 0.52, 0.06, 0.015, wrap=False, angle=-0.5),  # arm reaching to the seated one
    ])
    chair = np.maximum(tx.band(u, 0.24, 0.27) * tx.band(v, 0.1, 0.42), tx.band(v, 0.3, 0.32) * tx.band(u, 0.24, 0.44))
    rgb = tx.mix(rgb, dark, chair * 0.7)
    rgb = tx.mix(rgb, blue, seated * 0.8)
    rgb = tx.mix(rgb, red, standing * 0.7)
    wear = tx.fbm(SIZE, 52, octaves=6, base=6)
    rgb = tx.mix(rgb, (0.83, 0.79, 0.69), (wear - 0.45) * 2.0)  # paint lost to the bare stone
    return tx.image("tex_stele_paint", rgb)


def _label_image():
    """A museum card: faint lines of handwriting on cream paper."""
    u, v = tx.grid_uv(128)
    rgb = tx.fill(128, CARD)
    rng = np.random.default_rng(61)
    for k, y in enumerate((0.72, 0.52, 0.32)):
        end = 0.85 if k == 0 else rng.uniform(0.5, 0.8)
        line = tx.band(v, y - 0.03, y + 0.03, soft=0.01) * tx.band(u, 0.12, end, soft=0.01)
        line *= 0.4 + 0.6 * (np.sin(u * 90 + k) > -0.2)
        rgb = tx.mix(rgb, (0.25, 0.2, 0.16), line * 0.8)
    return tx.image("tex_label", rgb)


_MATS: dict[str, bpy.types.Material] = {}


def mats() -> dict[str, bpy.types.Material]:
    if not _MATS:
        _MATS.update({
            "hydria": tx.textured("antiq_hydria", _hydria_image(), roughness=0.75),
            "terracotta": tx.textured("antiq_terracotta", _terracotta_image(), roughness=0.85),
            "figurine": tx.textured("antiq_figurine", _figurine_image(), roughness=0.9),
            "limestone": tx.textured("antiq_limestone", _stone_image(), roughness=0.9),
            "stele_paint": tx.textured("antiq_stele_paint", _stele_paint_image(), roughness=0.9),
            "label": tx.textured("antiq_label", _label_image(), roughness=0.9),
            "glass": materials.glass("antiq_glass", color=(0.45, 0.7, 0.62), alpha=0.45),
            "bronze": materials.solid("antiq_bronze", (0.22, 0.2, 0.12), roughness=0.55),
            "felt": materials.solid("case_felt", FELT, roughness=1.0),
            "stand": materials.solid("case_stand", (0.12, 0.08, 0.05), roughness=0.6),
        })
        _MATS["bronze"].node_tree.nodes["Principled BSDF"].inputs["Metallic"].default_value = 0.7
    return _MATS


# ---- Objects ----

def _obj(name, bm, *mat_list, collection):
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    collection.objects.link(obj)
    for m in mat_list:
        mesh.materials.append(m)
    for p in mesh.polygons:
        p.use_smooth = True
    return obj


def place(obj, location, rot_z=0.0, tilt_x=0.0):
    obj.location = location
    obj.rotation_euler = (tilt_x, 0.0, rot_z)
    return obj


def hydria(name, collection, scale=1.0):
    """A Hadra hydria (~42 cm): foot, egg-shaped belly, narrow neck, flared lip; two side handles
    and one back handle. Front (no handle) faces -Y."""
    s = scale
    profile = [(0.0, 0.0), (0.058, 0.0), (0.062, 0.01), (0.05, 0.022), (0.044, 0.032), (0.07, 0.055),
               (0.112, 0.1), (0.14, 0.16), (0.15, 0.205), (0.145, 0.245), (0.125, 0.28), (0.095, 0.305),
               (0.062, 0.322), (0.046, 0.34), (0.043, 0.37), (0.05, 0.395), (0.072, 0.412), (0.076, 0.42),
               (0.062, 0.424), (0.04, 0.405), (0.036, 0.36)]
    profile = [(r * s, z * s) for r, z in profile]
    bm = shapes.lathe(profile, segments=40)
    clay = shapes.tube  # handles are tubes of the same clay
    # Side handles: horizontal loops on the shoulder at ±X.
    for side in (-1, 1):
        pts = shapes.arc((side * 0.148 * s, 0, 0.24 * s), 0.045 * s, -math.pi * 0.8, math.pi * 0.8, 10,
                         (side, 0, 0), (0, 1, 0))
        pts = [p + Vector((0, 0, 0.012 * s * math.sin(k / 10 * math.pi))) for k, p in enumerate(pts)]
        clay(pts, 0.011 * s, segments=8, bm=bm)
    # Back handle: from the shoulder up and out to the lip (+Y is the back).
    back = [Vector((0, 0.115, 0.285)), Vector((0, 0.15, 0.32)), Vector((0, 0.16, 0.36)),
            Vector((0, 0.145, 0.395)), Vector((0, 0.11, 0.412)), Vector((0, 0.07, 0.414))]
    clay([p * s for p in back], 0.013 * s, segments=8, bm=bm)
    return _obj(name, bm, mats()["hydria"], collection=collection)


def lagynos(name, collection):
    """A small jug with a low wide body, a tall narrow neck and one handle (common Hellenistic ware)."""
    profile = [(0.0, 0.0), (0.05, 0.0), (0.055, 0.008), (0.09, 0.03), (0.098, 0.06), (0.09, 0.08),
               (0.04, 0.1), (0.018, 0.115), (0.016, 0.2), (0.022, 0.215), (0.012, 0.218), (0.011, 0.2)]
    bm = shapes.lathe(profile, segments=32)
    shapes.tube([Vector((0, 0.07, 0.085)), Vector((0, 0.085, 0.13)), Vector((0, 0.06, 0.18)),
                 Vector((0, 0.02, 0.19))], 0.007, segments=8, bm=bm)
    return _obj(name, bm, mats()["terracotta"], collection=collection)


def oil_lamp(name, collection):
    """A mould-made oil lamp: round body, filling hole, a nozzle at the front and a ring handle."""
    profile = [(0.0, 0.0), (0.03, 0.0), (0.04, 0.006), (0.042, 0.016), (0.036, 0.026), (0.014, 0.03),
               (0.01, 0.026), (0.0, 0.024)]
    bm = shapes.lathe(profile, segments=28)
    shapes.tube([Vector((0, -0.03, 0.015)), Vector((0, -0.055, 0.016)), Vector((0, -0.068, 0.018))], 0.012,
                segments=10, bm=bm, taper=lambda t: 1.0 - 0.25 * t)
    shapes.tube(shapes.arc((0, 0.045, 0.02), 0.012, -math.pi / 2, math.pi, 8, (0, 1, 0), (0, 0, 1)), 0.004,
                segments=6, bm=bm)
    return _obj(name, bm, mats()["terracotta"], collection=collection)


def unguentarium(name, collection):
    """A small spindle-shaped glass bottle for perfumed oil."""
    profile = [(0.0, 0.0), (0.006, 0.0), (0.008, 0.02), (0.03, 0.055), (0.034, 0.07), (0.026, 0.09),
               (0.01, 0.11), (0.008, 0.15), (0.013, 0.158), (0.01, 0.16), (0.006, 0.15)]
    bm = shapes.lathe(profile, segments=24)
    return _obj(name, bm, mats()["glass"], collection=collection)


def figurine(name, collection):
    """A standing draped woman (Tanagra type, ~25 cm) on a small base: himation folds, head turned,
    the right arm wrapped across the chest."""
    def folds(th, z):
        return 1.0 + 0.08 * math.sin(11 * th + z * 40) * max(0.0, 1.0 - z / 0.2)

    profile = [(0.0, 0.012), (0.04, 0.012), (0.043, 0.03), (0.037, 0.07), (0.032, 0.11), (0.028, 0.15),
               (0.031, 0.18), (0.03, 0.2), (0.022, 0.212), (0.01, 0.218), (0.0, 0.22)]
    lean = Matrix.Rotation(0.05, 4, "Y")
    bm = shapes.lathe(profile, segments=28, ripple=folds, squash=0.72, matrix=lean)
    head = Matrix.Translation(lean @ Vector((0.004, -0.002, 0.236))) @ Matrix.Rotation(0.3, 4, "Z")
    bmesh.ops.create_uvsphere(bm, u_segments=14, v_segments=10, radius=0.017,
                              matrix=head @ Matrix.Diagonal((0.9, 1.0, 1.15, 1.0)), calc_uvs=True)
    bmesh.ops.create_uvsphere(bm, u_segments=10, v_segments=8, radius=0.01,
                              matrix=head @ Matrix.Translation((0, 0.011, 0.012)), calc_uvs=True)  # hair knot
    arm = [lean @ Vector(p) for p in ((0.03, -0.004, 0.195), (0.03, -0.022, 0.17), (0.01, -0.03, 0.168),
                                       (-0.014, -0.026, 0.19))]
    shapes.tube(arm, 0.008, segments=8, bm=bm, taper=lambda t: 1.0 - 0.3 * t)
    bmesh.ops.create_cube(bm, size=1.0, calc_uvs=True,
                          matrix=Matrix.Translation((0, 0, 0.006)) @ Matrix.Diagonal((0.09, 0.07, 0.012, 1.0)))
    return _obj(name, bm, mats()["figurine"], collection=collection)


def stele(name, collection):
    """A painted limestone gravestone (~45 cm): a slab with a pediment, corner acroteria and a
    painted panel. Front faces -Y."""
    w, d, h = 0.3, 0.05, 0.36
    bm = shapes.box_uv((w, d, h), Matrix.Translation((0, 0, h / 2)))
    ped = 0.08  # pediment: a triangular prism on top
    verts = []
    for y in (-d / 2, d / 2):
        verts.append([bm.verts.new((-w / 2 - 0.01, y, h)), bm.verts.new((w / 2 + 0.01, y, h)),
                      bm.verts.new((0, y, h + ped))])
    bm.faces.new(verts[0])
    bm.faces.new(list(reversed(verts[1])))
    for i in range(3):
        j = (i + 1) % 3
        bm.faces.new((verts[0][j], verts[0][i], verts[1][i], verts[1][j]))
    for x in (-w / 2, w / 2):  # acroteria: small blocks at the pediment corners
        bmesh.ops.create_cube(bm, size=1.0, calc_uvs=True,
                              matrix=Matrix.Translation((x, 0, h + 0.015)) @ Matrix.Diagonal((0.035, d, 0.03, 1.0)))
    bmesh.ops.create_cube(bm, size=1.0, calc_uvs=True,  # a moulding under the pediment
                          matrix=Matrix.Translation((0, 0, h - 0.01)) @ Matrix.Diagonal((w + 0.02, d + 0.012, 0.02, 1.0)))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    obj = _obj(name, bm, mats()["limestone"], collection=collection)
    paint = shapes.panel(0.24, 0.26, Matrix.Translation((0, -d / 2 - 0.002, 0.18)))
    _obj(name + "_paint", paint, mats()["stele_paint"], collection=collection).parent = obj
    for p in obj.data.polygons:
        p.use_smooth = False
    return obj


def coins(name, collection, count=5, seed=3):
    """A few worn bronze coins lying on the felt."""
    bm = bmesh.new()
    rng = np.random.default_rng(seed)
    for k in range(count):
        r = rng.uniform(0.009, 0.014)
        m = (Matrix.Translation((k * 0.035 - count * 0.0175, rng.uniform(-0.01, 0.01), 0.002))
             @ Matrix.Rotation(rng.uniform(-0.15, 0.15), 4, "X"))
        bmesh.ops.create_cone(bm, cap_ends=True, segments=14, radius1=r, radius2=r * 0.97, depth=0.003, matrix=m)
    obj = _obj(name, bm, mats()["bronze"], collection=collection)
    for p in obj.data.polygons:
        p.use_smooth = False
    return obj


def label(name, collection):
    """A small museum card on a slanted holder, facing -Y."""
    bm = shapes.panel(0.07, 0.04, Matrix.Rotation(-0.6, 4, "X") @ Matrix.Translation((0, 0, 0.02)))
    return _obj(name, bm, mats()["label"], collection=collection)


def felt(name, collection, size):
    """The dark felt the objects sit on inside a case."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0, matrix=Matrix.Diagonal((*size, 1.0)) @ Matrix.Translation((0, 0, 0.5)))
    obj = _obj(name, bm, mats()["felt"], collection=collection)
    for p in obj.data.polygons:
        p.use_smooth = False
    return obj


def stand(name, collection, height, top=0.06):
    """A small dark riser that lifts an object to eye level inside the case."""
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=16, radius1=top, radius2=top, depth=height,
                          matrix=Matrix.Translation((0, 0, height / 2)))
    obj = _obj(name, bm, mats()["stand"], collection=collection)
    for p in obj.data.polygons:
        p.use_smooth = False
    return obj


def relic_sherd(name, collection, glow_mat):
    """The relic: a thick, broken piece of a painted jar. Its outer face is clay; the break and the
    inner face glow, as if light were caught inside it."""
    outline = [(-0.07, -0.05), (-0.02, -0.065), (0.015, -0.045), (0.06, -0.058), (0.075, -0.01),
               (0.055, 0.03), (0.068, 0.06), (0.02, 0.07), (-0.01, 0.05), (-0.05, 0.065), (-0.078, 0.02),
               (-0.06, -0.01)]
    outline = [(x * 1.25, z * 1.25) for x, z in outline]
    bm, edge_faces = shapes.sherd(outline, curve_r=0.12, thickness=0.02, rings=4)
    for f in edge_faces:
        f.material_index = 1
    for f in bm.faces:  # inner (concave) skin, facing -Y towards the pot's centre, also glows
        if f.material_index == 0 and f.normal.y < -0.3:
            f.material_index = 1
    clay = tx.textured("relic_clay", bpy.data.images["tex_hydria"], roughness=0.6, emission_strength=0.25)
    obj = _obj(name, bm, clay, glow_mat, collection=collection)
    for p in obj.data.polygons:
        p.use_smooth = p.material_index == 0
    return obj
