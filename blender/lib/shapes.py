"""Mesh builders for small hand-made objects: lathe (turned) shapes, tubes, flat UV panels.

All builders fill and return a bmesh with a "UVMap" layer, so generated textures map onto them.
"""

import math

import bmesh
from mathutils import Matrix, Vector


def _uv(bm: bmesh.types.BMesh):
    return bm.loops.layers.uv.get("UVMap") or bm.loops.layers.uv.new("UVMap")


def lathe(profile, segments=32, bm=None, ripple=None, squash=1.0, matrix=None):
    """Spin a side profile [(radius, z), …] (bottom → top, may turn back inside) about Z.

    UV: u goes around, v follows z between the profile's lowest and highest point.
    ripple(theta, z) → radius factor, for folds and dents. squash scales Y (flattened bodies).
    A zero radius at either end closes the shape with a point.
    """
    bm = bm or bmesh.new()
    uv = _uv(bm)
    zs = [z for _, z in profile]
    zmin, zmax = min(zs), max(zs)
    rings = []
    for r, z in profile:
        ring = []
        for s in range(segments + 1):  # the seam is doubled so u can reach 1
            th = s / segments * math.tau
            rr = r * (ripple(th, z) if ripple else 1.0)
            co = Vector((rr * math.cos(th), rr * math.sin(th) * squash, z))
            if matrix is not None:
                co = matrix @ co
            ring.append(bm.verts.new(co))
        rings.append(ring)
    for i in range(len(rings) - 1):
        va = (profile[i][1] - zmin) / (zmax - zmin)
        vb = (profile[i + 1][1] - zmin) / (zmax - zmin)
        for s in range(segments):
            quad = (rings[i][s], rings[i][s + 1], rings[i + 1][s + 1], rings[i + 1][s])
            face = bm.faces.new(quad)
            for loop, (u, v) in zip(face.loops, ((s, va), (s + 1, va), (s + 1, vb), (s, vb))):
                loop[uv].uv = (u / segments, v)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    return bm


def tube(points, radius, segments=10, bm=None, taper=None):
    """Sweep a circle along a polyline of Vectors (handles, arms, nozzles). Ends are capped."""
    bm = bm or bmesh.new()
    uv = _uv(bm)
    pts = [Vector(p) for p in points]
    rings = []
    for i, p in enumerate(pts):
        if i == 0:
            d = pts[1] - pts[0]
        elif i == len(pts) - 1:
            d = pts[-1] - pts[-2]
        else:
            d = pts[i + 1] - pts[i - 1]
        rot = d.normalized().to_track_quat("Z", "Y").to_matrix()
        r = radius * (taper(i / (len(pts) - 1)) if taper else 1.0)
        ring = []
        for s in range(segments):
            th = s / segments * math.tau
            ring.append(bm.verts.new(p + rot @ Vector((r * math.cos(th), r * math.sin(th), 0))))
        rings.append(ring)
    for i in range(len(rings) - 1):
        for s in range(segments):
            t = (s + 1) % segments
            face = bm.faces.new((rings[i][s], rings[i][t], rings[i + 1][t], rings[i + 1][s]))
            for loop in face.loops:
                loop[uv].uv = (s / segments, i / (len(rings) - 1))
    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[-1])
    return bm


def arc(center, radius, a0, a1, steps, axis_u, axis_v):
    """Points on a circular arc in the plane spanned by axis_u, axis_v."""
    c, u, v = Vector(center), Vector(axis_u), Vector(axis_v)
    return [c + u * (radius * math.cos(a0 + (a1 - a0) * k / steps)) + v * (radius * math.sin(a0 + (a1 - a0) * k / steps))
            for k in range(steps + 1)]


def panel(width, height, matrix, bm=None):
    """A flat quad in X/Z facing -Y with UVs 0–1 (painted panels, labels)."""
    bm = bm or bmesh.new()
    uv = _uv(bm)
    w, h = width / 2, height / 2
    vs = [bm.verts.new(matrix @ Vector(c)) for c in ((-w, 0, -h), (w, 0, -h), (w, 0, h), (-w, 0, h))]
    face = bm.faces.new(vs)
    for loop, t in zip(face.loops, ((0, 0), (1, 0), (1, 1), (0, 1))):
        loop[uv].uv = t
    return bm


def box_uv(size, matrix, bm=None):
    """A box with UVs on every face (via create_cube's calc_uvs)."""
    bm = bm or bmesh.new()
    _uv(bm)
    bmesh.ops.create_cube(bm, size=1.0, calc_uvs=True,
                          matrix=matrix @ Matrix.Diagonal((*size, 1.0)))
    return bm


def sherd(outline, curve_r, thickness, rings=3):
    """A broken pottery fragment: an irregular outline [(x, z), …] bent around a pot of radius curve_r.

    Returns (bm, edge_faces): the outer and inner skins plus the side faces along the break, so the
    break can get its own material.
    """
    bm = bmesh.new()
    uv = _uv(bm)
    cx = sum(p[0] for p in outline) / len(outline)
    cz = sum(p[1] for p in outline) / len(outline)

    def bend(x, z, inset):
        r = curve_r - inset
        a = x / curve_r
        return Vector((r * math.sin(a), r * math.cos(a) - curve_r, z))

    def skin(inset, flip):
        centre = bm.verts.new(bend(cx, cz, inset))
        layers = []
        for k in range(1, rings + 1):
            t = k / rings
            layers.append([bm.verts.new(bend(cx + (x - cx) * t, cz + (z - cz) * t, inset)) for x, z in outline])
        n = len(outline)
        faces = []
        for i in range(n):
            j = (i + 1) % n
            faces.append(bm.faces.new((centre, layers[0][i], layers[0][j])[:: -1 if flip else 1]))
            for k in range(rings - 1):
                q = (layers[k][i], layers[k + 1][i], layers[k + 1][j], layers[k][j])
                faces.append(bm.faces.new(q[:: -1 if flip else 1]))
        for f in faces:
            for loop in f.loops:
                loop[uv].uv = (loop.vert.co.x * 3 + 0.5, loop.vert.co.z * 3 + 0.5)
        return layers[-1]

    outer = skin(0.0, flip=True)
    inner = skin(thickness, flip=False)
    edges = []
    n = len(outline)
    for i in range(n):
        j = (i + 1) % n
        edges.append(bm.faces.new((outer[i], outer[j], inner[j], inner[i])))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    return bm, edges
