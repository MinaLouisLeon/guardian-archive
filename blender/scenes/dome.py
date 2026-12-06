"""M2 dome scene. Step 1: massing. Step 2: exterior details and materials.

Collège Saint Marc, Shatby, at night. References: img-ref/st-marc/ (Saint-Marc_Alexandria.jpg,
College Saint Marc,Alexandria.jpg, Collège Saint Marc, Alexandria.jpg, images.jpg, images (1).jpg).

What the photos show:
- One long, symmetric main building facing the sports field: red brick with cream stone, three storeys
  (stone-framed windows at the bottom, arched loggias with balustrades in the middle, square windows on
  top), a carved cornice, and a flat roof with a balustrade.
- End pavilions that step forward, each with a triangular gable.
- A central stone pavilion that rises higher: three arched doors, a brick panel with an inscription, a
  gabled front (red brick with a round window), a square base, a drum, a tall cream dome ringed with
  small round windows, and a tall cylindrical lantern with a small cap dome.
- The field and lawn in front; dense modern high-rises behind.

Web constraint: glTF does not carry procedural textures, so the look comes from geometry (pilasters,
bands, arches, frames) and solid / emissive materials. Details are merged into one mesh per material
to keep draw calls low.

Sizes are estimated from the photos (no plans). Each is a named constant so corrections are one line.
Seats (camera descent): seat_01 high above Shatby → seat_02 at dome level → seat_03 at the main door.
"""

import math

import bmesh
import bpy
from mathutils import Matrix, Vector

from lib import antiquities, cracks, lighting, markers, materials

# ---- Main building (facade on y = 0, facing -Y towards the field) ----
FACADE_W, BLOCK_D, BLOCK_H = 150.0, 16.0, 18.0  # three storeys + cornice
PARAPET_H = 1.2
END_PAV_W, END_PAV_PROJ, END_PAV_H, END_GABLE_H = 18.0, 2.0, 20.0, 4.0
REAR_WING_L = 50.0  # wings going back from the ends and the centre (courtyards behind)
FLOORS = (0.0, 6.0, 12.0, 17.2)  # floor lines: ground, loggia, top, cornice
BAY = 4.4  # target bay width

# ---- Central pavilion and dome ----
CENTER_W, CENTER_PROJ, CENTER_H = 28.0, 3.0, 24.0
TOWER_W, TOWER_D, TOWER_H = 22.0, 18.0, 30.0  # upper block under the dome
TOWER_GABLE_H = 5.0  # gabled front with the round window
BASE_W, BASE_H = 16.0, 3.0  # square base under the drum, behind the gable
DRUM_R, DRUM_H = 8.0, 4.0
DOME_R, DOME_RISE = 8.0, 1.2  # dome is taller than a hemisphere (z scale)
DOME_OCULI, OCULUS_ELEV = 8, math.radians(28)
LANTERN_BASE_R, LANTERN_BASE_H = 3.4, 1.2
LANTERN_R, LANTERN_H = 2.5, 5.0
CAP_R, CAP_RISE = 2.5, 1.1

# ---- Site ----
FORECOURT_D = 14.0  # paved strip between building and field
FIELD_W, FIELD_D = 100.0, 55.0
GROUND = 1000.0  # large enough that its edge is lost in the fog
LAMP_XS = (-60.0, -36.0, -12.0, 12.0, 36.0, 60.0)
# Background high-rises (x, y, w, d, h): a fixed, schematic skyline behind the school.
SKYLINE = [(-110, 95, 22, 18, 42), (-75, 110, 18, 20, 55), (-40, 120, 25, 16, 38), (-5, 135, 20, 20, 60),
           (30, 118, 24, 18, 46), (65, 105, 18, 22, 52), (100, 98, 26, 18, 40), (135, 112, 20, 20, 58),
           (-145, 120, 20, 20, 35), (160, 80, 18, 18, 33)]

# ---- Colours (linear RGB) ----
BRICK = (0.36, 0.09, 0.07)
STONE = (0.80, 0.71, 0.55)
DOME_STONE = (0.86, 0.79, 0.64)
GLASS = (0.02, 0.025, 0.035)
WARM_LIGHT = (1.0, 0.68, 0.36)

COLLECTION = "dome_exterior"
ROOM_COLLECTION = "museum_room"
_active = [COLLECTION]  # the collection new objects go into


def _collection() -> bpy.types.Collection:
    name = _active[0]
    col = bpy.data.collections.get(name)
    if col is None:
        col = bpy.data.collections.new(name)
        bpy.context.scene.collection.children.link(col)
    return col


def _link(name: str, bm: bmesh.types.BMesh, mat: bpy.types.Material) -> bpy.types.Object:
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    _collection().objects.link(obj)
    materials.assign(obj, mat)
    return obj


class Batch:
    """Collects primitives into one bmesh per material key; `finish()` makes one object per key."""

    def __init__(self, mats: dict[str, bpy.types.Material]):
        self.mats = mats
        self.bms: dict[str, bmesh.types.BMesh] = {}

    def _bm(self, key):
        return self.bms.setdefault(key, bmesh.new())

    def box(self, key, size, center, rot_z=0.0):
        m = Matrix.Translation(center) @ Matrix.Rotation(rot_z, 4, "Z") @ Matrix.Diagonal((*size, 1.0))
        bmesh.ops.create_cube(self._bm(key), size=1.0, matrix=m)

    def disc_y(self, key, radius, thickness, center, segments=20):
        """A flat cylinder facing -Y (round windows on a facade)."""
        m = Matrix.Translation(center) @ Matrix.Rotation(math.pi / 2, 4, "X")
        bmesh.ops.create_cone(self._bm(key), cap_ends=True, segments=segments, radius1=radius,
                              radius2=radius, depth=thickness, matrix=m)

    def disc_on(self, key, radius, thickness, center, normal, segments=16):
        """A flat cylinder whose axis follows `normal` (round windows on the dome)."""
        rot = Vector(normal).to_track_quat("Z", "Y").to_matrix().to_4x4()
        bmesh.ops.create_cone(self._bm(key), cap_ends=True, segments=segments, radius1=radius,
                              radius2=radius, depth=thickness, matrix=Matrix.Translation(center) @ rot)

    def arch(self, key, cx, z0, width, rect_h, y_front, thickness, rot_z=0.0):
        """An arch-shaped slab facing -Y: rectangle + half disc. Its back sits on y_front.

        rot_z turns it about the point (cx, y_front) so arches can sit on side walls too.
        Built in a scratch bmesh (so the bisect touches only this arch), then merged in.
        """
        tmp = bmesh.new()
        y = y_front - thickness / 2
        z_top = z0 + rect_h
        bmesh.ops.create_cube(tmp, size=1.0, matrix=Matrix.Translation((cx, y, z0 + rect_h / 2))
                              @ Matrix.Diagonal((width, thickness, rect_h, 1.0)))
        cone = bmesh.new()
        bmesh.ops.create_cone(cone, cap_ends=True, segments=20, radius1=width / 2, radius2=width / 2,
                              depth=thickness, matrix=Matrix.Translation((cx, y, z_top)) @ Matrix.Rotation(math.pi / 2, 4, "X"))
        bmesh.ops.bisect_plane(cone, geom=cone.verts[:] + cone.edges[:] + cone.faces[:], plane_co=(0, 0, z_top),
                               plane_no=(0, 0, 1), clear_inner=True)
        scratch = bpy.data.meshes.new("_arch_tmp")
        cone.to_mesh(scratch)
        cone.free()
        tmp.from_mesh(scratch)
        if rot_z:
            bmesh.ops.rotate(tmp, verts=tmp.verts, cent=(cx, y_front, 0), matrix=Matrix.Rotation(rot_z, 3, "Z"))
        tmp.to_mesh(scratch)
        tmp.free()
        self._bm(key).from_mesh(scratch)
        bpy.data.meshes.remove(scratch)

    def finish(self, prefix):
        for key, bm in self.bms.items():
            _link(f"{prefix}_{key}", bm, self.mats[key])
        self.bms = {}


# ---- Massing primitives (one object each) ----

def box(name, size, center, mat):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0, matrix=Matrix.Translation(center) @ Matrix.Diagonal((*size, 1.0)))
    return _link(name, bm, mat)


def box_on_ground(name, w, d, h, x, y_front, mat, z0=0.0):
    """A box whose front face sits on y = y_front and bottom on z0 (extends towards +Y)."""
    return box(name, (w, d, h), (x, y_front + d / 2, z0 + h / 2), mat)


def cylinder(name, radius, depth, z0, mat, x=0.0, y=0.0, segments=48, caps=True):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=caps, segments=segments, radius1=radius, radius2=radius, depth=depth,
                          matrix=Matrix.Translation((x, y, z0 + depth / 2)))
    return _smooth(_link(name, bm, mat))


# The secret door sits in the drum wall, at the back (+Y). The drum walls are built as rings of
# DRUM_SEG quads, and the segments in DOOR_SEGS are left open for the doorway.
DRUM_SEG = 64
DOOR_SEGS = {15, 16}  # 84.4°–95.6°: a 1.49 m opening centred on +Y (90°)


def ring_wall(name, radius, z0, z1, mat, cx, cy, inward, skip=frozenset(), segments=DRUM_SEG):
    """An uncapped cylindrical wall with some segments left open. inward=True faces the centre."""
    bm = bmesh.new()
    step = math.tau / segments
    rim = [(cx + radius * math.cos(k * step), cy + radius * math.sin(k * step)) for k in range(segments)]
    low = [bm.verts.new((x, y, z0)) for x, y in rim]
    high = [bm.verts.new((x, y, z1)) for x, y in rim]
    for k in range(segments):
        if k in skip:
            continue
        j = (k + 1) % segments
        quad = (low[k], low[j], high[j], high[k])  # counter-clockwise seen from outside: faces outward
        bm.faces.new(quad[::-1] if inward else quad)
    loose = [v for v in bm.verts if not v.link_faces]
    bmesh.ops.delete(bm, geom=loose, context="VERTS")
    return _smooth(_link(name, bm, mat))


def dome(name, radius, rise, z0, mat, x=0.0, y=0.0, segments=48):
    """A hemisphere scaled by `rise` in Z, sitting on z0."""
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segments, v_segments=segments // 2, radius=radius)
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, 0),
                           plane_no=(0, 0, 1), clear_inner=True)
    bmesh.ops.scale(bm, vec=(1, 1, rise), verts=bm.verts)
    bmesh.ops.translate(bm, vec=Vector((x, y, z0)), verts=bm.verts)
    return _smooth(_link(name, bm, mat))


def _smooth(obj: bpy.types.Object) -> bpy.types.Object:
    """Smooth curved surfaces (dome, drum, lantern) but keep sharp rims (caps, edges)."""
    obj.data.shade_smooth()
    obj.data.set_sharp_from_angle(angle=math.radians(40))
    return obj


def gable(name, width, depth, height, x, y_front, z0, mat):
    """A triangular prism (pitched gable) running back from y_front, ridge along Y."""
    bm = bmesh.new()
    hw = width / 2
    front = [bm.verts.new((x - hw, y_front, z0)), bm.verts.new((x + hw, y_front, z0)),
             bm.verts.new((x, y_front, z0 + height))]
    back = [bm.verts.new((v.co.x, y_front + depth, v.co.z)) for v in front]
    bm.faces.new(front[::-1])
    bm.faces.new(back)
    for i in range(3):
        j = (i + 1) % 3
        bm.faces.new((front[i], front[j], back[j], back[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return _link(name, bm, mat)


# ---- Facade details ----

def _lit(i: int, floor: int, salt: int) -> bool:
    """Deterministic 'random' lit windows (about one in three), so every build looks the same."""
    return (i * 73 + floor * 31 + salt * 17) % 7 < 2


def facade_run(b: Batch, x0: float, x1: float, y_front: float, salt: int, height: float = FLOORS[3]):
    """Bays of brick facade between x0 and x1: pilasters, floor bands and three storeys of openings."""
    n = max(1, round((x1 - x0) / BAY))
    bw = (x1 - x0) / n
    # floor bands and pilasters (stone)
    for z in FLOORS[1:3]:
        b.box("stone", (x1 - x0, 0.35, 0.45), ((x0 + x1) / 2, y_front - 0.17, z))
    for k in range(n + 1):
        b.box("stone", (0.7, 0.25, height), (x0 + k * bw, y_front - 0.12, height / 2))
    for i in range(n):
        cx = x0 + (i + 0.5) * bw
        # ground floor: stone frame + tall window
        b.box("stone", (0.62 * bw, 0.14, 4.0), (cx, y_front - 0.07, 3.1))
        b.box("lit" if _lit(i, 0, salt) else "glass", (0.44 * bw, 0.22, 3.2), (cx, y_front - 0.11, 3.1))
        # loggia: stone arch surround, dark (or lit) arch opening, balustrade strip
        b.arch("stone", cx, FLOORS[1] + 0.5, 0.74 * bw, 2.6, y_front, 0.14)
        b.arch("lit" if _lit(i, 1, salt) else "glass", cx, FLOORS[1] + 0.7, 0.6 * bw, 2.5, y_front, 0.22)
        b.box("stone", (0.6 * bw, 0.4, 1.0), (cx, y_front - 0.3, FLOORS[1] + 1.2))
        # top floor: square window in a stone frame
        b.box("stone", (0.5 * bw, 0.14, 2.8), (cx, y_front - 0.07, FLOORS[2] + 2.3))
        b.box("lit" if _lit(i, 2, salt) else "glass", (0.36 * bw, 0.22, 2.2), (cx, y_front - 0.11, FLOORS[2] + 2.3))


def cornice(b: Batch, x0: float, x1: float, y_front: float, z: float):
    b.box("stone", (x1 - x0 + 0.6, 1.0, 0.8), ((x0 + x1) / 2, y_front - 0.3, z + 0.4))


def build(scene: bpy.types.Scene) -> None:
    mats = {
        "brick": materials.solid("brick", BRICK, roughness=0.9),
        "stone": materials.solid("stone_cream", STONE, roughness=0.75),
        "dome": materials.solid("stone_dome", DOME_STONE, roughness=0.7),
        "glass": materials.solid("window_dark", GLASS, roughness=0.3),
        "lit": materials.emissive("window_lit", WARM_LIGHT, strength=3.0),
        "lamp": materials.emissive("lamp", WARM_LIGHT, strength=8.0),
        "metal": materials.solid("lamp_post", (0.05, 0.05, 0.05), roughness=0.5),
        "line": materials.solid("field_line", (0.8, 0.8, 0.78), roughness=0.9),
    }
    roof = materials.solid("roof_flat", (0.3, 0.29, 0.27), roughness=0.9)
    ground = materials.solid("ground", (0.12, 0.12, 0.13), roughness=0.95)
    paving = materials.solid("paving", (0.25, 0.24, 0.23), roughness=0.95)
    grass = materials.solid("field_grass", (0.12, 0.2, 0.09), roughness=0.95)
    city = materials.solid("city_blocks", (0.16, 0.16, 0.18), roughness=0.9)
    b = Batch(mats)

    # ---- Site ----
    box("ground", (GROUND, GROUND, 0.2), (0, 0, -0.1), ground)
    box("forecourt", (FACADE_W + 20, FORECOURT_D, 0.05), (0, -FORECOURT_D / 2, 0.025), paving)
    field_y = -FORECOURT_D - 6 - FIELD_D / 2
    box("field", (FIELD_W, FIELD_D, 0.08), (0, field_y, 0.04), grass)
    for size, c in (((FIELD_W - 4, 0.15, 0.02), (0, field_y - FIELD_D / 2 + 2, 0.09)),
                    ((FIELD_W - 4, 0.15, 0.02), (0, field_y + FIELD_D / 2 - 2, 0.09)),
                    ((0.15, FIELD_D - 4, 0.02), (-FIELD_W / 2 + 2, field_y, 0.09)),
                    ((0.15, FIELD_D - 4, 0.02), (FIELD_W / 2 - 2, field_y, 0.09)),
                    ((0.15, FIELD_D - 4, 0.02), (0, field_y, 0.09))):
        b.box("line", size, c)
    for x in LAMP_XS:
        b.box("metal", (0.2, 0.2, 5.0), (x, -FORECOURT_D + 1.0, 2.5))
        b.box("lamp", (0.6, 0.6, 0.6), (x, -FORECOURT_D + 1.0, 5.2))

    # ---- Main block (brick), roof, parapet, rear wings ----
    box_on_ground("main_block", FACADE_W, BLOCK_D, BLOCK_H, 0, 0, mats["brick"])
    box_on_ground("main_roof", FACADE_W - 0.2, BLOCK_D - 0.2, 0.05, 0, 0.1, roof, z0=BLOCK_H)
    box_on_ground("main_parapet", FACADE_W, 0.5, PARAPET_H, 0, 0, mats["stone"], z0=BLOCK_H)
    for name, x in (("rear_wing_west", -(FACADE_W - END_PAV_W) / 2), ("rear_wing_east", (FACADE_W - END_PAV_W) / 2),
                    ("rear_wing_centre", 0.0)):
        box_on_ground(name, END_PAV_W, REAR_WING_L, BLOCK_H, x, BLOCK_D, mats["brick"])

    run_in = CENTER_W / 2  # facade runs between the centre pavilion and the end pavilions
    run_out = FACADE_W / 2 - END_PAV_W
    facade_run(b, -run_out, -run_in, 0.0, salt=1)
    facade_run(b, run_in, run_out, 0.0, salt=2)
    cornice(b, -run_out, -run_in, 0.0, FLOORS[3])
    cornice(b, run_in, run_out, 0.0, FLOORS[3])

    # ---- End pavilions: brick with stone corners, windows, cornice, stone gable ----
    for side, sx in (("west", -1), ("east", 1)):
        x = sx * (FACADE_W - END_PAV_W) / 2
        yf = -END_PAV_PROJ
        box_on_ground(f"end_pavilion_{side}", END_PAV_W, BLOCK_D + END_PAV_PROJ, END_PAV_H, x, yf, mats["brick"])
        for cx in (x - END_PAV_W / 2 + 0.6, x + END_PAV_W / 2 - 0.6):
            b.box("stone", (1.2, 0.3, END_PAV_H), (cx, yf - 0.15, END_PAV_H / 2))
        facade_run(b, x - END_PAV_W / 2 + 1.2, x + END_PAV_W / 2 - 1.2, yf, salt=3 + sx, height=END_PAV_H - 1.0)
        cornice(b, x - END_PAV_W / 2, x + END_PAV_W / 2, yf, END_PAV_H - 0.8)
        gable(f"end_gable_{side}", END_PAV_W, 3.0, END_GABLE_H, x, yf, END_PAV_H, mats["stone"])
        gable(f"end_gable_{side}_infill", END_PAV_W - 3.0, 0.2, END_GABLE_H - 1.2, x, yf - 0.1, END_PAV_H + 0.4,
              mats["brick"])

    # ---- Central pavilion (stone): three arched doors, arched windows, top windows ----
    yc = -CENTER_PROJ
    box_on_ground("centre_pavilion", CENTER_W, BLOCK_D + CENTER_PROJ, CENTER_H, 0, yc, mats["stone"])
    for i, cx in enumerate((-4.5, 0.0, 4.5)):
        b.arch("glass", cx, 0.0, 3.2, 3.6, yc, 0.25)  # doors
        b.arch("lit" if i != 1 else "glass", cx, FLOORS[1] + 0.8, 2.8, 2.6, yc, 0.25)
        b.box("lit" if i == 1 else "glass", (2.0, 0.25, 2.2), (cx, yc - 0.12, FLOORS[2] + 2.3))
    for cx in (-11.0, 11.0):  # side bays of the pavilion
        for z in (3.1, FLOORS[1] + 2.3, FLOORS[2] + 2.3):
            b.box("glass", (1.6, 0.25, 2.6), (cx, yc - 0.12, z))
    b.box("brick", (12.0, 0.2, 3.0), (0, yc - 0.1, FLOORS[3] + 2.6))  # inscription panel
    b.box("stone", (9.0, 0.3, 1.6), (0, yc - 0.25, FLOORS[3] + 2.6))  # the inscription slab
    cornice(b, -CENTER_W / 2, CENTER_W / 2, yc, CENTER_H - 0.8)

    # ---- Tower, gable with the round window ----
    yt = yc + 1.0
    box_on_ground("centre_tower", TOWER_W, TOWER_D, TOWER_H - CENTER_H, 0, yt, mats["brick"], z0=CENTER_H)
    for cx in (-TOWER_W / 2 + 0.7, TOWER_W / 2 - 0.7):
        b.box("stone", (1.4, 0.3, TOWER_H - CENTER_H), (cx, yt - 0.15, (TOWER_H + CENTER_H) / 2))
    for cx in (-5.0, -1.7, 1.7, 5.0):
        b.box("glass", (1.6, 0.22, 2.4), (cx, yt - 0.11, CENTER_H + 3.0))
    cornice(b, -TOWER_W / 2, TOWER_W / 2, yt, TOWER_H - 0.8)
    gable("centre_gable", TOWER_W, 3.0, TOWER_GABLE_H, 0, yt, TOWER_H, mats["stone"])
    gable("centre_gable_infill", TOWER_W - 3.0, 0.2, TOWER_GABLE_H - 1.2, 0, yt - 0.1, TOWER_H + 0.4, mats["brick"])
    b.disc_y("stone", 1.5, 0.3, (0, yt - 0.35, TOWER_H + 1.9))
    b.disc_y("lit", 1.1, 0.3, (0, yt - 0.5, TOWER_H + 1.9))

    # ---- Base, drum, dome, lantern ----
    gable_back = yt + 3.0
    dx, dy = 0.0, gable_back + BASE_W / 2
    box("dome_base", (BASE_W, BASE_W, BASE_H), (dx, dy, TOWER_H + BASE_H / 2), mats["stone"])
    z = TOWER_H + BASE_H
    # The drum and band are open (no caps) so the museum room inside the dome is not roofed over.
    ring_wall("dome_drum", DRUM_R, z, z + DRUM_H, mats["dome"], dx, dy, inward=False, skip=DOOR_SEGS)
    cylinder("dome_drum_band", DRUM_R + 0.35, 0.5, z + DRUM_H - 0.5, mats["stone"], dx, dy, caps=False)
    for k in range(8):  # drum windows; one faces the front (270°), none where the secret door is (90°)
        a = k * math.tau / 8
        if k == 2:
            continue
        n = Vector((math.cos(a), math.sin(a), 0))
        c = Vector((dx, dy, z + DRUM_H / 2 - 0.2)) + n * (DRUM_R + 0.05)
        b.box("lit" if k % 3 == 0 else "glass", (1.4, 0.25, 2.0), c, rot_z=a + math.pi / 2)
    z += DRUM_H
    dome("dome", DOME_R, DOME_RISE, z, mats["dome"], dx, dy)
    for k in range(DOME_OCULI):  # small round windows ringing the dome
        a = k * math.tau / DOME_OCULI
        n = Vector((math.cos(OCULUS_ELEV) * math.cos(a), math.cos(OCULUS_ELEV) * math.sin(a),
                    math.sin(OCULUS_ELEV) / DOME_RISE)).normalized()
        p = Vector((dx + DOME_R * math.cos(OCULUS_ELEV) * math.cos(a), dy + DOME_R * math.cos(OCULUS_ELEV) * math.sin(a),
                    z + DOME_R * DOME_RISE * math.sin(OCULUS_ELEV)))
        b.disc_on("stone", 0.75, 0.35, p, n)
        b.disc_on("glass", 0.5, 0.45, p + n * 0.05, n)
    z += DOME_R * DOME_RISE - 0.6
    cylinder("lantern_base", LANTERN_BASE_R, LANTERN_BASE_H, z, mats["stone"], dx, dy, segments=24)
    z += LANTERN_BASE_H
    cylinder("lantern", LANTERN_R, LANTERN_H, z, mats["dome"], dx, dy, segments=24)
    for k in range(6):  # lantern slots
        a = k * math.tau / 6
        n = Vector((math.cos(a), math.sin(a), 0))
        b.box("glass", (0.8, 0.2, 2.6), Vector((dx, dy, z + LANTERN_H / 2)) + n * (LANTERN_R + 0.02),
              rot_z=a + math.pi / 2)
    z += LANTERN_H
    cylinder("lantern_ring", LANTERN_R + 0.3, 0.4, z - 0.2, mats["stone"], dx, dy, segments=24)
    dome("lantern_cap", CAP_R, CAP_RISE, z, mats["dome"], dx, dy, segments=24)
    dome_top = (dx, dy, z + CAP_R * CAP_RISE)

    # ---- Schematic skyline behind ----
    for i, (x, y, w, d, h) in enumerate(SKYLINE):
        box(f"city_{i:02d}", (w, d, h), (x, y, h / 2), city)

    b.finish("details")

    # ---- Lighting: shared night setup + two warm uplights on the dome ----
    lighting.setup_night(scene, warm_at=(0.0, -8.0, 6.0), fog_near=60.0, fog_far=380.0)
    scene["background"] = list(lighting.FOG_COLOR)  # the horizon blends into the fog on the site
    dome_mid = Vector((dx, dy, TOWER_H + BASE_H + DRUM_H + 4.0))
    for side in (-1, 1):
        spot = bpy.data.lights.new(f"dome_uplight_{'w' if side < 0 else 'e'}", type="SPOT")
        spot.color = lighting.WARM
        spot.energy = 8000.0
        spot.spot_size = math.radians(75)  # wide and soft: a glow over the dome, not two hotspots
        spot.spot_blend = 1.0
        spot.shadow_soft_size = 2.0
        obj = bpy.data.objects.new(spot.name, spot)
        # On the tower roof, at its front corners, raised above the dome base: a clear line to the dome.
        obj.location = (side * (TOWER_W / 2 - 1.0), yt + 1.0, TOWER_H + 2.0)
        obj.rotation_mode = "QUATERNION"
        obj.rotation_quaternion = (dome_mid + Vector((0, 0, 4.0)) - obj.location).to_track_quat("-Z", "Y")
        _collection().objects.link(obj)

    markers.add_seat(1, location=(30.0, -165.0, 80.0), look_at=dome_mid)  # high above Shatby
    markers.add_seat(2, location=(14.0, -55.0, 42.0), look_at=dome_mid)  # at dome level, over the field
    # At the front drum window: the camera then passes through it into the museum room (a cut on the site).
    # Far enough back to frame the gable, the window above it and the dome rising behind.
    markers.add_seat(3, location=(dx, dy - DRUM_R - 10.0, TOWER_H + BASE_H + 7.0),
                     look_at=(dx, dy - DRUM_R, TOWER_H + BASE_H + 3.5))
    scene["dome_top"] = list(dome_top)

    build_museum_room(dx, dy, TOWER_H + BASE_H)


# ---- Steps 3–4 (revised): the museum room INSIDE the dome ----
# The story (docs/01, 02, 03): the dome, known as the school's church, holds a museum room with the
# antiquities found while the school was built, and the guardian's secret room is attached to it.
# So the room is the space under the dome itself: the drum is its wall, the dome's inner shell its
# ceiling, and moonlight comes in through the drum windows and the dome's round windows. The look
# follows the school church photo (img-ref/st-marc/Collège Saint Marc - church.jpg): pale stone,
# arched openings, warm hanging lights; the floor follows the school postcards (tiles with a cross).
#
# Named objects the site drives:
#   relic            the glowing antiquity (hotspot_relic sits above it)
#   secret_crack     the glowing crack beside the secret door (with debris and a child light): hide it
#                    until the relic is pressed
#   secret_door      the panel in the drum wall that swings open (origin on its hinge, rotate about Z)
#   secret_passage   the lit way behind it, towards the guardian's room
ROOM_R = DRUM_R - 0.4  # inner face of the drum wall
INNER_RISE = DOME_R * DOME_RISE - 1.0  # inner shell height: stays under the lantern's base
TILE = 0.6
WAINSCOT_H = 1.1
CASE_BASE = (1.6, 0.8, 0.9)  # display case plinth (long side runs along the wall)
CASE_GLASS = (1.5, 0.7, 0.6)
CASE_RING = 4.6  # cases stand in a ring, leaving a clear aisle from the front window to the door
CASE_ANGLES = (0, 60, 120, 180, 240, 300)  # degrees; 90° (door) and 270° (front window) stay clear
RELIC_CASE = 0  # the case on the right (+X)
DOOR_H = 2.4
PASSAGE_L = 3.0

PLASTER = (0.78, 0.72, 0.6)
SHELL = (0.84, 0.79, 0.68)
WOOD = (0.2, 0.12, 0.07)
TILE_LIGHT = (0.68, 0.62, 0.52)
TILE_DARK = (0.12, 0.09, 0.07)
BRASS = (0.6, 0.45, 0.2)
GOLD_GLOW = (1.0, 0.75, 0.35)
NIGHT_WINDOW = (0.12, 0.18, 0.35)


def _inner_shell(name, cx, cy, z0, mat):
    """The dome seen from inside: a hemisphere facing the centre, under the outer dome."""
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=DRUM_SEG, v_segments=24, radius=ROOM_R)
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, 0),
                           plane_no=(0, 0, 1), clear_inner=True)
    bmesh.ops.scale(bm, vec=(1, 1, INNER_RISE / ROOM_R), verts=bm.verts)
    bmesh.ops.translate(bm, vec=Vector((cx, cy, z0)), verts=bm.verts)
    bmesh.ops.reverse_faces(bm, faces=bm.faces)
    return _smooth(_link(name, bm, mat))


# What each case holds, as (builder, t, r, stand height, extra turn): t runs along the case (left → right
# as the visitor faces it), r towards the back. Only kinds of object found at Shatby (docs/03, memory 1).
CASE_CONTENTS = {
    0: [("relic", 0.0, 0.05, 0.12, 0.0), ("label", 0.0, -0.24, 0.0, 0.0)],
    1: [("hydria", -0.3, 0.05, 0.0, 0.0), ("coins", 0.3, -0.05, 0.0, 0.3), ("label", -0.3, -0.27, 0.0, 0.0),
        ("label", 0.32, -0.22, 0.0, 0.0)],
    2: [("figurine", -0.25, 0.05, 0.1, 0.25), ("unguentarium", 0.3, 0.05, 0.06, 0.0),
        ("label", -0.25, -0.24, 0.0, 0.0), ("label", 0.3, -0.24, 0.0, 0.0)],
    3: [("stele", -0.2, 0.08, 0.0, 0.0), ("lagynos", 0.42, 0.0, 0.0, 0.6), ("label", -0.2, -0.26, 0.0, 0.0)],
    4: [("hydria_small", 0.25, 0.05, 0.0, 0.2), ("oil_lamp", -0.35, -0.02, 0.08, -0.3),
        ("label", 0.25, -0.27, 0.0, 0.0), ("label", -0.35, -0.24, 0.0, 0.0)],
    5: [("figurine", 0.3, 0.05, 0.1, -0.3), ("oil_lamp", -0.15, 0.0, 0.0, 0.4), ("coins", -0.45, -0.1, 0.0, -0.2),
        ("label", 0.3, -0.24, 0.0, 0.0)],
}


def _fill_case(i: int, pos: Vector, a: float, floor: float) -> Vector:
    """Put felt, risers, antiquities and labels in case i. Returns the first object's centre."""
    col = _collection()
    radial = Vector((math.cos(a), math.sin(a), 0))
    tangent = Vector((-math.sin(a), math.cos(a), 0))  # the visitor's right when facing the case is -tangent
    face = a - math.pi / 2  # turns an object's front (-Y) towards the room's centre
    antiquities.place(antiquities.felt(f"case_{i}_felt", col, (CASE_GLASS[0] - 0.04, CASE_GLASS[1] - 0.04, 0.015)),
                      pos + Vector((0, 0, floor)), rot_z=a + math.pi / 2)
    first = None
    for k, (kind, t, r, lift, turn) in enumerate(CASE_CONTENTS[i]):
        spot = pos - tangent * t + radial * r + Vector((0, 0, floor + 0.015))
        name = f"case_{i}_{kind}_{k}"
        if lift:
            antiquities.place(antiquities.stand(name + "_stand", col, lift), spot)
            spot = spot + Vector((0, 0, lift))
        if kind == "relic":
            obj = antiquities.relic_sherd("relic", col, materials.emissive("relic_glow", GOLD_GLOW, strength=8.0))
            spot = spot + Vector((0, 0, 0.1))  # the sherd stands upright on its riser
            antiquities.place(obj, spot, rot_z=face + math.pi + 0.5, tilt_x=0.15)  # outer, painted face to the visitor
        elif kind == "hydria":
            obj = antiquities.place(antiquities.hydria(name, col), spot, rot_z=face + turn)
        elif kind == "hydria_small":
            obj = antiquities.place(antiquities.hydria(name, col, scale=0.8), spot, rot_z=face + turn)
        elif kind == "stele":  # leaning back a little on a hidden support
            obj = antiquities.place(antiquities.stele(name, col), spot, rot_z=face + turn, tilt_x=-0.12)
        else:
            builder = getattr(antiquities, kind)
            obj = antiquities.place(builder(name, col), spot, rot_z=face + turn)
        if first is None:
            first = spot
    return first


def build_museum_room(dx: float, dy: float, floor_z: float) -> None:
    _active[0] = ROOM_COLLECTION
    centre = Vector((dx, dy, floor_z))
    mats = {
        "plaster": materials.solid("room_plaster", PLASTER, roughness=0.85),
        "wood": materials.solid("room_wood", WOOD, roughness=0.6),
        "tile": materials.solid("room_tile", TILE_LIGHT, roughness=0.5),
        "tile_dark": materials.solid("room_tile_cross", TILE_DARK, roughness=0.5),
        "brass": materials.solid("room_brass", BRASS, roughness=0.35),
        "glass": materials.glass("case_glass"),
        "window": materials.emissive("room_window_night", NIGHT_WINDOW, strength=0.8),
        "lamp": materials.emissive("room_lamp", lighting.WARM, strength=6.0),
    }
    shell_mat = materials.solid("room_dome_shell", SHELL, roughness=0.8)
    passage_mat = materials.emissive("secret_passage_glow", lighting.WARM, strength=2.5)
    b = Batch(mats)
    wall_top = floor_z + DRUM_H

    # ---- Floor: a tiled disc, a small dark cross on every tile (postcard pattern) ----
    floor = bmesh.new()
    bmesh.ops.create_cone(floor, cap_ends=True, segments=DRUM_SEG, radius1=ROOM_R + 0.05, radius2=ROOM_R + 0.05,
                          depth=0.12, matrix=Matrix.Translation(centre + Vector((0, 0, -0.04))))
    _link("room_floor", floor, mats["tile"])
    n = int(ROOM_R / TILE)
    for i in range(-n, n):
        for j in range(-n, n):
            c = Vector(((i + 0.5) * TILE, (j + 0.5) * TILE))
            if c.length > ROOM_R - 0.5:
                continue
            p = centre + Vector((c.x, c.y, 0.026))
            b.box("tile_dark", (0.16, 0.03, 0.012), p, rot_z=math.pi / 4)
            b.box("tile_dark", (0.16, 0.03, 0.012), p, rot_z=-math.pi / 4)
    border = bmesh.new()  # a dark ring around the edge
    bmesh.ops.create_cone(border, cap_ends=False, segments=DRUM_SEG, radius1=ROOM_R - 0.25, radius2=ROOM_R - 0.25,
                          depth=0.01, matrix=Matrix.Translation(centre + Vector((0, 0, 0.022))))
    _link("room_floor_border", border, mats["tile_dark"])

    # ---- Walls: the inside of the drum, wainscot, cornice; the dome's inner shell above ----
    ring_wall("room_wall", ROOM_R, floor_z, wall_top, mats["plaster"], dx, dy, inward=True, skip=DOOR_SEGS)
    ring_wall("room_wainscot", ROOM_R - 0.04, floor_z, floor_z + WAINSCOT_H, mats["wood"], dx, dy, inward=True,
              skip=DOOR_SEGS)
    ring_wall("room_cornice", ROOM_R - 0.12, wall_top - 0.3, wall_top + 0.25, mats["plaster"], dx, dy, inward=True)
    _inner_shell("room_dome_shell", dx, dy, wall_top, shell_mat)

    # Night windows: the drum windows (as outside) and the dome's round windows, seen from inside.
    for k in range(8):
        if k == 2:  # the secret door is here
            continue
        a = k * math.tau / 8
        nrm = Vector((math.cos(a), math.sin(a), 0))
        p = centre + Vector((0, 0, DRUM_H / 2 - 0.2)) + nrm * (ROOM_R - 0.02)
        b.box("window", (1.2, 0.04, 1.9), p, rot_z=a + math.pi / 2)
        b.box("plaster", (1.5, 0.08, 0.15), p + Vector((0, 0, 1.02)) - nrm * 0.02, rot_z=a + math.pi / 2)  # sill above
    elev = math.radians(28)
    for k in range(DOME_OCULI):
        a = k * math.tau / DOME_OCULI
        out = Vector((math.cos(elev) * math.cos(a), math.cos(elev) * math.sin(a), math.sin(elev)))
        p = Vector((dx + ROOM_R * out.x, dy + ROOM_R * out.y, wall_top + INNER_RISE * out.z))
        inward = -Vector((out.x / ROOM_R, out.y / ROOM_R, out.z / INNER_RISE)).normalized()
        b.disc_on("window", 0.55, 0.04, p + inward * 0.03, inward)

    # ---- Display cases in a ring, each with antiquities; the relic in RELIC_CASE ----
    relic_at = None
    for i, deg in enumerate(CASE_ANGLES):
        a = math.radians(deg)
        radial = Vector((math.cos(a), math.sin(a), 0))
        pos = centre + radial * CASE_RING
        turn = a + math.pi / 2
        top = CASE_BASE[2]
        b.box("wood", CASE_BASE, pos + Vector((0, 0, top / 2)), rot_z=turn)
        b.box("brass", (CASE_GLASS[0] + 0.04, CASE_GLASS[1] + 0.04, 0.04), pos + Vector((0, 0, top + 0.02)), rot_z=turn)
        b.box("glass", CASE_GLASS, pos + Vector((0, 0, top + CASE_GLASS[2] / 2 + 0.04)), rot_z=turn)
        at = _fill_case(i, pos, a, top + 0.04)
        if i == RELIC_CASE:
            relic_at = at

    # ---- The relic's light: a warm glow that spills onto the felt and the glass ----
    markers.add_hotspot("relic", location=relic_at + Vector((0, 0, 0.3)))
    glow = bpy.data.lights.new("relic_glow", type="POINT")
    glow.color = GOLD_GLOW
    glow.energy = 12.0
    glow.shadow_soft_size = 0.2
    glow_obj = bpy.data.objects.new("relic_glow", glow)
    glow_obj.location = relic_at + Vector((0, 0, 0.2))
    _collection().objects.link(glow_obj)

    # ---- The secret door in the drum wall (+Y), hinged on its left edge ----
    step = math.tau / DRUM_SEG
    a0, a1 = min(DOOR_SEGS) * step, (max(DOOR_SEGS) + 1) * step
    edge_x = ROOM_R * math.cos(a0)  # the opening's half width (x of its right edge, relative to dx)
    chord_y = ROOM_R * math.sin(a0)  # the inner face of the wall at the opening
    door_w = 2 * edge_x - 0.002  # a hairline seam only: a wider gap shows the lit passage and gives the door away
    door_t = 0.3
    door_bm = bmesh.new()
    bmesh.ops.create_cube(door_bm, size=1.0, matrix=Matrix.Translation((door_w / 2, door_t / 2, DOOR_H / 2))
                          @ Matrix.Diagonal((door_w, door_t, DOOR_H, 1.0)))
    door = _link("secret_door", door_bm, mats["plaster"])
    door.location = (dx - door_w / 2, dy + chord_y, floor_z)  # origin = hinge edge
    # The wainscot continues across the door so it hides in the wall; parented so it swings with it.
    panel_bm = bmesh.new()
    bmesh.ops.create_cube(panel_bm, size=1.0, matrix=Matrix.Translation((door_w / 2, -0.03, WAINSCOT_H / 2))
                          @ Matrix.Diagonal((door_w, 0.06, WAINSCOT_H, 1.0)))
    panel = _link("secret_door_wainscot", panel_bm, mats["wood"])
    panel.parent = door

    # Jambs and lintel close the wall's thickness around the opening.
    depth = DRUM_R - chord_y + 0.15
    yj = dy + chord_y + depth / 2
    for side in (-1, 1):
        b.box("plaster", (0.12, depth, DRUM_H), Vector((dx + side * (edge_x + 0.06), yj, floor_z + DRUM_H / 2)))
    b.box("plaster", (2 * edge_x + 0.24, depth, DRUM_H - DOOR_H), Vector((dx, yj, floor_z + (DRUM_H + DOOR_H) / 2)))

    # The crack opens along the door's hidden outline: up the free edge (the seam between door and wall),
    # then along the top. The wall's half stays (`secret_crack`, with the debris and the glow light); the
    # door's half (`secret_crack_door`) is parented to the door and swings away with it. The site hides
    # both until the relic is pressed (lib/cracks.py).
    tile_top = floor_z + 0.02
    seam_x = dx - door_w / 2 + door_w  # the door's free edge

    def crack_surface(s, t, side):
        """Distance in front of the door/wall plane: the door's wainscot stands 6 cm proud, the wall's ~4 cm."""
        if t < WAINSCOT_H - 0.02:  # t is measured from the tile top
            return 0.06 if side == "moving" else 0.04
        return 0.0

    _, crack_door = cracks.seam_crack(
        "secret_crack", _collection(), origin=(seam_x, dy + chord_y, tile_top),
        right=(1, 0, 0), up=(0, 0, 1), out=(0, -1, 0),
        seam=[(0.0, 0.0), (0.0, DOOR_H - 0.02), (-door_w * 0.7, DOOR_H - 0.02)],
        surface_mats=[mats["plaster"], mats["wood"]], surface=crack_surface,
        face_mat=lambda s, t, side: 1 if t < WAINSCOT_H - 0.02 else 0, floor_z=tile_top, seed=7)
    crack_door.parent = door
    crack_door.matrix_parent_inverse = Matrix.Translation(-Vector(door.location))  # keep it where it was built
    markers.add_hotspot("secret_door", location=(dx, dy + chord_y - 0.3, floor_z + 1.3))

    # The way behind the door, towards the guardian's room: a short lit passage. From outside it reads
    # as a small stone housing on the roof behind the dome, which the front views never see.
    py0 = dy + DRUM_R + 0.15
    pw = door_w + 0.4
    pz = floor_z + (DOOR_H + 0.3) / 2
    box("secret_passage_floor", (pw + 0.4, PASSAGE_L, 0.12), (dx, py0 + PASSAGE_L / 2, floor_z - 0.06), mats["wood"])
    for side in (-1, 1):
        box("secret_passage_wall", (0.2, PASSAGE_L, DOOR_H + 0.3), (dx + side * (pw / 2 + 0.1), py0 + PASSAGE_L / 2, pz),
            mats["plaster"])
    box("secret_passage_ceiling", (pw + 0.4, PASSAGE_L, 0.2), (dx, py0 + PASSAGE_L / 2, floor_z + DOOR_H + 0.4),
        mats["plaster"])
    box("secret_passage", (pw, 0.1, DOOR_H + 0.3), (dx, py0 + PASSAGE_L, pz), passage_mat)

    # ---- Lights: one hanging lamp under the dome, a faint cool moonlight from the windows ----
    lamp_z = wall_top + 1.4
    b.box("brass", (0.04, 0.04, INNER_RISE - 2.0), Vector((dx, dy, lamp_z + (INNER_RISE - 2.0) / 2 + 0.3)))
    b.box("lamp", (0.7, 0.7, 0.35), Vector((dx, dy, lamp_z)))
    for name, energy, color, at in (("room_lamp_light", 1500.0, lighting.WARM, Vector((dx, dy, lamp_z - 0.4))),
                                    ("room_moonlight", 120.0, lighting.MOON, Vector((dx, dy - ROOM_R + 1.5, floor_z + 2.5)))):
        light = bpy.data.lights.new(name, type="POINT")
        light.color = color
        light.energy = energy
        light.shadow_soft_size = 0.5
        obj = bpy.data.objects.new(name, light)
        obj.location = at
        _collection().objects.link(obj)

    b.finish("room")
    eye = floor_z + 1.6
    markers.add_seat(4, location=(dx, dy - ROOM_R + 1.3, eye), look_at=(dx, dy + 2.0, eye - 0.3))  # just inside
    markers.add_seat(5, location=relic_at + Vector((-2.0, -1.6, 0.6)), look_at=relic_at)  # at the relic
    markers.add_seat(6, location=(dx + 0.8, dy + chord_y - 3.4, eye), look_at=(dx, dy + chord_y, floor_z + 1.3))
    _active[0] = COLLECTION
