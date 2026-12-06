"""A glowing crack along a seam (a hidden door's outline in a wall, a trapdoor in a floor): a recessed,
jagged fissure with branches, chipped edges, bare patches where plaster fell away, debris below, and
warm light coming from inside.

The crack is split along the seam into two objects:
  fixed   the side that stays (the wall): its half of the fissure, its branches and chips, the debris,
          and a child light;
  moving  the side that moves (the door): its half, branches and chips. Parent it to the door, so the
          broken edge swings away with it and nothing is left hanging in the air.

Each half is built in front of its surface, with the seam line deeper than the broken edge, so the
fissure reads as cut in. The glow is a texture across the fissure (bright at the seam, dark at the
broken edge) used as emission, so it survives glTF export.

Coordinates: a 2D frame on the surface, s along `right`, t along `up`, `out` towards the viewer.
`surface(s, t, side)` is the surface's distance along `out` for side "fixed" or "moving" (for steps such
as a wainscot). The seam is a polyline [(s, t), …]; the fixed side is on the right of its direction
of travel (for a seam running up, that is +s).
"""

import math

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

from lib import textures as tx

GLOW_CORE = (1.0, 0.78, 0.42)
GLOW_MID = (0.95, 0.5, 0.18)
GLOW_EDGE = (0.1, 0.055, 0.03)
UNDERLAYER = (0.36, 0.28, 0.2)  # rough masonry where plaster fell away
EDGE_LIFT = 0.008  # the broken edge stands just proud of the surface
SEAM_LIFT = 0.001  # the seam line sits deeper: the fissure reads as cut in
SIDES = ("fixed", "moving")


def _glow_image():
    w, h = 128, 8
    u = (np.arange(w) + 0.5) / w
    d = np.abs(u - 0.5) * 2  # 0 at the seam (u = 0.5), 1 at the broken edge
    rgb = np.zeros((w, 3))
    rgb[:] = GLOW_EDGE
    rgb = tx.mix(rgb, GLOW_MID, np.clip((0.75 - d) / 0.35, 0, 1))
    rgb = tx.mix(rgb, GLOW_CORE, np.clip((0.3 - d) / 0.2, 0, 1))
    return tx.image("tex_crack_glow", np.repeat(rgb[None, :, :], h, axis=0))


class _Frame:
    def __init__(self, origin, right, up, out, surface):
        self.o, self.r, self.u, self.n = Vector(origin), Vector(right), Vector(up), Vector(out)
        self.surface = surface

    def at(self, s, t, side, lift=0.0):
        """World point on `side`'s surface at (s, t), `lift` metres towards the viewer."""
        return self.o + self.r * s + self.u * t + self.n * (self.surface(s, t, side) + lift)


def _resample(seam, step, rng, jitter):
    """Points every ~step along the seam polyline, nudged a little off the line (plaster breaks unevenly)."""
    pts = []
    for (s0, t0), (s1, t1) in zip(seam, seam[1:]):
        a, b = np.array((s0, t0), float), np.array((s1, t1), float)
        k = max(1, int(np.linalg.norm(b - a) / step))
        for i in range(k):
            pts.append(a + (b - a) * i / k)
    pts.append(np.array(seam[-1], float))
    out = [pts[0]]
    for p in pts[1:-1]:
        out.append(p + rng.normal(0, jitter, 2))
    out.append(pts[-1])
    return out


def _normals(pts):
    """Per-point unit direction and the normal towards the fixed side."""
    dirs, nrms = [], []
    for i in range(len(pts)):
        d = pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]
        d = d / (np.linalg.norm(d) + 1e-9)
        dirs.append(d)
        nrms.append(np.array((d[1], -d[0])))
    return dirs, nrms


def _walk(rng, start, direction, length, steps, wander):
    """A jagged path leaving `start` along `direction`: short straight runs with sharp turns."""
    heading = math.atan2(direction[0], direction[1])
    pts = [np.array(start, float)]
    seg = length / steps
    for _ in range(steps):
        ang = heading + rng.normal(0, wander)
        pts.append(pts[-1] + seg * rng.uniform(0.7, 1.3) * np.array((math.sin(ang), math.cos(ang))))
    return pts


def _uv_face(bm, uv, verts, us):
    f = bm.faces.new(verts)
    for loop, u in zip(f.loops, us):
        loop[uv].uv = (u, 0.5)


def _seam_half(bm, uv, fr, pts, nrms, widths, side):
    """One side of the fissure along the seam: from the seam line out to that side's broken edge."""
    sign = 1 if side == "fixed" else -1
    u_edge = 1.0 if side == "fixed" else 0.0
    rows = []
    for p, n, w in zip(pts, nrms, widths):
        seam = bm.verts.new(fr.at(*p, side, lift=SEAM_LIFT))
        edge = bm.verts.new(fr.at(*(p + n * sign * w), side, lift=EDGE_LIFT))
        rows.append((seam, edge))
    for i in range(len(rows) - 1):
        _uv_face(bm, uv, (rows[i][0], rows[i][1], rows[i + 1][1], rows[i + 1][0]), (0.5, u_edge, u_edge, 0.5))


def _branch(bm, uv, fr, pts, widths, rng, side, depth):
    """A whole (two-sided) thin crack inside one side's surface."""
    _, nrms = _normals(pts)
    rows = []
    for p, n, w in zip(pts, nrms, widths):
        rows.append((bm.verts.new(fr.at(*(p - n * w * rng.uniform(0.6, 1.3)), side, lift=EDGE_LIFT)),
                     bm.verts.new(fr.at(*p, side, lift=EDGE_LIFT - depth)),
                     bm.verts.new(fr.at(*(p + n * w * rng.uniform(0.6, 1.3)), side, lift=EDGE_LIFT))))
    for i in range(len(rows) - 1):
        for k, (ua, ub) in enumerate(((0.0, 0.5), (0.5, 1.0))):
            _uv_face(bm, uv, (rows[i][k], rows[i][k + 1], rows[i + 1][k + 1], rows[i + 1][k]), (ua, ub, ub, ua))


def _flake(bm, fr, side, centre, radius, rng, lift, thickness, sides=6):
    """An irregular flat polygon on the surface (a chip of plaster or a bare patch)."""
    s0, t0 = centre
    rot = rng.uniform(0, math.tau)
    ring = [(s0 + radius * rng.uniform(0.4, 1.0) * math.cos(rot + k / sides * math.tau),
             t0 + radius * rng.uniform(0.4, 1.0) * math.sin(rot + k / sides * math.tau)) for k in range(sides)]
    front = [bm.verts.new(fr.at(s, t, side, lift=lift + thickness)) for s, t in ring]
    bm.faces.new(front)
    if thickness > 0:
        back = [bm.verts.new(fr.at(s, t, side, lift=lift)) for s, t in ring]
        for k in range(sides):
            j = (k + 1) % sides
            bm.faces.new((back[k], back[j], front[j], front[k]))


def _merge(bm, tmp):
    mesh = bpy.data.meshes.new("_crack_tmp")
    tmp.to_mesh(mesh)
    tmp.free()
    bm.from_mesh(mesh)
    bpy.data.meshes.remove(mesh)


def _rubble(bm, at, radius, rng):
    """A small broken lump lying on the floor."""
    tmp = bmesh.new()
    bmesh.ops.create_icosphere(tmp, subdivisions=1, radius=radius)
    for v in tmp.verts:
        v.co *= rng.uniform(0.6, 1.15)
        v.co.z *= 0.55
    bmesh.ops.rotate(tmp, verts=tmp.verts, cent=(0, 0, 0), matrix=Matrix.Rotation(rng.uniform(0, math.tau), 3, "Z"))
    bmesh.ops.translate(tmp, verts=tmp.verts, vec=Vector(at) + Vector((0, 0, radius * 0.35)))
    _merge(bm, tmp)


def _object(name, collection, bms, slots):
    out_bm = bmesh.new()
    for i, bm in bms.items():
        mesh = bpy.data.meshes.new("_part")
        bm.to_mesh(mesh)
        bm.free()
        for p in mesh.polygons:
            p.material_index = i
        out_bm.from_mesh(mesh)
        bpy.data.meshes.remove(mesh)
    mesh = bpy.data.meshes.new(name)
    out_bm.to_mesh(mesh)
    out_bm.free()
    for m in slots:
        mesh.materials.append(m)
    obj = bpy.data.objects.new(name, mesh)
    collection.objects.link(obj)
    return obj


def seam_crack(name, collection, origin, right, up, out, seam, surface_mats, surface, face_mat,
               floor_z=None, seed=7, glow_strength=3.5, light_energy=4.0, fade_from=0.7):
    """Build the crack along `seam`. Returns (fixed_obj, moving_obj); the moving one is named
    `<name>_door`. `surface_mats` lists the surface's materials (chips use them) and
    `face_mat(s, t, side)` picks one. The fissure fades out over the seam's last (1 - fade_from)."""
    rng = np.random.default_rng(seed)
    fr = _Frame(origin, right, up, out, surface)
    glow = tx.textured(f"{name}_glow", _glow_image(), roughness=1.0, emission_strength=glow_strength)
    under = bpy.data.materials.get(f"{name}_underlayer") or bpy.data.materials.new(f"{name}_underlayer")
    under.use_nodes = True
    under.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (*UNDERLAYER, 1.0)
    under.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 1.0

    # Material slots: 0 glow, 1 underlayer, 2.. the surface's own materials.
    slots = [glow, under, *surface_mats]
    bms = {side: {i: bmesh.new() for i in range(len(slots))} for side in SIDES}
    uvs = {side: bms[side][0].loops.layers.uv.new("UVMap") for side in SIDES}

    # ---- The fissure along the seam: each side breaks unevenly, with deeper bites here and there ----
    pts = _resample(seam, 0.045, rng, jitter=0.0012)
    dirs, nrms = _normals(pts)
    n = len(pts)

    def envelope(i):
        f = i / (n - 1)
        ramp = min(1.0, f / 0.06)
        fade = 1.0 if f < fade_from else max(0.0, 1.0 - (f - fade_from) / (1.0 - fade_from))
        return ramp * fade

    widths = {}
    for side in SIDES:
        w = []
        for i in range(n):
            bite = 2.2 if rng.random() < 0.12 else 1.0
            w.append(0.0015 + 0.014 * envelope(i) * rng.uniform(0.3, 1.5) * bite)
        widths[side] = w
        _seam_half(bms[side][0], uvs[side], fr, pts, nrms, w, side)

    # ---- Branches: thin cracks running off into each side and fading out ----
    for k, side in enumerate(("fixed", "moving", "fixed", "moving", "fixed")):
        i0 = int((n - 1) * (0.15 + 0.6 * k / 4 + rng.uniform(-0.04, 0.04)))
        sign = 1 if side == "fixed" else -1
        lean = rng.uniform(0.35, 0.9)  # radians away from the seam, towards its direction of travel
        away = nrms[i0] * sign * math.cos(lean) + dirs[i0] * math.sin(lean)
        start = pts[i0] + nrms[i0] * sign * widths[side][i0] * 0.6
        b_pts = _walk(rng, start, away, rng.uniform(0.18, 0.42) * (0.5 + envelope(i0) * 0.5), 9, 0.5)
        w0 = max(0.002, widths[side][i0] * 0.4)
        _branch(bms[side][0], uvs[side], fr, b_pts, [w0 * (1 - j / len(b_pts)) + 0.0008 for j in range(len(b_pts))],
                rng, side, depth=0.005)
        j = len(b_pts) // 2
        spur_dir = b_pts[j + 1] - b_pts[j]
        spur_dir = np.array((spur_dir[0] + sign * 0.05, spur_dir[1] + 0.05))
        spur = _walk(rng, b_pts[j], spur_dir, 0.1, 5, 0.45)
        _branch(bms[side][0], uvs[side], fr, spur, [0.0025 * (1 - m / len(spur)) + 0.0006 for m in range(len(spur))],
                rng, side, depth=0.003)

    # ---- Chipped edges and bare patches, on both sides of the seam ----
    for _ in range(36):
        side = SIDES[int(rng.integers(0, 2))]
        sign = 1 if side == "fixed" else -1
        i = int(rng.integers(2, n - 2))
        if envelope(i) < 0.2:
            continue
        c = pts[i] + nrms[i] * sign * (widths[side][i] + rng.uniform(0.004, 0.025)) + dirs[i] * rng.uniform(-0.02, 0.02)
        _flake(bms[side][2 + face_mat(*c, side)], fr, side, c, rng.uniform(0.005, 0.015), rng, lift=0.001,
               thickness=rng.uniform(0.003, 0.007), sides=int(rng.integers(4, 7)))
    for _ in range(9):
        side = SIDES[int(rng.integers(0, 2))]
        sign = 1 if side == "fixed" else -1
        i = int(rng.integers(3, n - 3))
        if envelope(i) < 0.4:
            continue
        c = pts[i] + nrms[i] * sign * (widths[side][i] + 0.012)
        _flake(bms[side][1], fr, side, c, rng.uniform(0.014, 0.035), rng, lift=0.0015, thickness=0.0, sides=11)

    # ---- Debris on the floor below the seam's start (it stays with the wall) ----
    if floor_z is not None:
        base = fr.at(*pts[0], "fixed")
        for _ in range(12):
            at = base + fr.r * rng.uniform(-0.25, 0.2) + fr.n * rng.uniform(0.03, 0.35)
            at.z = floor_z
            _rubble(bms["fixed"][2] if rng.random() < 0.6 else bms["fixed"][1], at, rng.uniform(0.006, 0.02), rng)
        dust = bmesh.new()
        bmesh.ops.create_circle(dust, cap_ends=True, segments=10, radius=0.13)
        for v in dust.verts:
            v.co *= rng.uniform(0.5, 1.0)
        bmesh.ops.translate(dust, verts=dust.verts, vec=base + fr.n * 0.16)
        for v in dust.verts:
            v.co.z = floor_z + 0.004
        _merge(bms["fixed"][2], dust)  # fallen plaster dust: the first surface material

    fixed = _object(name, collection, bms["fixed"], slots)
    moving = _object(f"{name}_door", collection, bms["moving"], slots)

    # ---- Warm light spilling out of the seam onto the wall around it (goes with the fixed half) ----
    light = bpy.data.lights.new(f"{name}_light", type="POINT")
    light.color = GLOW_MID
    light.energy = light_energy
    light.shadow_soft_size = 0.05
    lobj = bpy.data.objects.new(f"{name}_light", light)
    collection.objects.link(lobj)
    lobj.parent = fixed
    mid = pts[int(n * 0.3)]
    lobj.location = fr.at(*mid, "fixed", lift=0.3)
    return fixed, moving
