"""Small generated textures (numpy → packed Blender images) and textured materials.

glTF keeps image textures but not procedural nodes, so surface detail (clay grain, painted bands,
wear) is painted into small images here. Images are packed into the .blend and exported as WEBP.
Colours are given in sRGB (0–1), the way a painter picks them.
"""

import math

import bpy
import numpy as np


# ---- Noise ----

def _resize(grid: np.ndarray, h: int, w: int) -> np.ndarray:
    """Bilinear resize that wraps horizontally (textures wrap around lathe shapes)."""
    gh, gw = grid.shape
    ys = np.linspace(0, gh - 1, h)
    xs = np.linspace(0, gw, w, endpoint=False)
    y0 = np.floor(ys).astype(int)
    y1 = np.minimum(y0 + 1, gh - 1)
    x0 = np.floor(xs).astype(int) % gw
    x1 = (x0 + 1) % gw
    fy = (ys - np.floor(ys))[:, None]
    fx = (xs - np.floor(xs))[None, :]
    top = grid[y0][:, x0] * (1 - fx) + grid[y0][:, x1] * fx
    bot = grid[y1][:, x0] * (1 - fx) + grid[y1][:, x1] * fx
    return top * (1 - fy) + bot * fy


def fbm(size: int, seed: int, octaves: int = 5, base: int = 4) -> np.ndarray:
    """Fractal value noise in 0–1, size × size."""
    rng = np.random.default_rng(seed)
    out = np.zeros((size, size))
    amp, total = 1.0, 0.0
    for o in range(octaves):
        n = base * 2 ** o
        out += amp * _resize(rng.random((n, n)), size, size)
        total += amp
        amp *= 0.5
    out /= total
    return (out - out.min()) / (np.ptp(out) + 1e-9)


def mix(a, b, t):
    """Blend colour arrays a → b by mask t (broadcast over RGB)."""
    t = np.clip(t, 0, 1)[..., None]
    return np.asarray(a) * (1 - t) + np.asarray(b) * t


def fill(size: int, color) -> np.ndarray:
    return np.ones((size, size, 3)) * np.asarray(color)


def grid_uv(size: int):
    """Pixel centres as (u, v) in 0–1; v = 0 is the bottom row."""
    c = (np.arange(size) + 0.5) / size
    return np.meshgrid(c, c)


def ellipse(u, v, cu, cv, ru, rv, angle=0.0, wrap=True):
    """Soft mask of a rotated ellipse centred at (cu, cv)."""
    du = u - cu
    if wrap:
        du = (du + 0.5) % 1.0 - 0.5
    dv = v - cv
    ca, sa = math.cos(angle), math.sin(angle)
    x = (du * ca + dv * sa) / ru
    y = (-du * sa + dv * ca) / rv
    d = np.sqrt(x * x + y * y)
    return np.clip((1.0 - d) * 6.0, 0, 1)


def band(v, v0, v1, soft=0.004):
    """Soft horizontal stripe between v0 and v1."""
    return np.clip((v - v0) / soft, 0, 1) * np.clip((v1 - v) / soft, 0, 1)


# ---- Images and materials ----

def image(name: str, rgb: np.ndarray) -> bpy.types.Image:
    """Store an (h, w, 3) sRGB array (row 0 = bottom) as a packed image; replaces an older one."""
    old = bpy.data.images.get(name)
    if old is not None:
        bpy.data.images.remove(old)
    h, w, _ = rgb.shape
    img = bpy.data.images.new(name, width=w, height=h, alpha=False)
    rgba = np.concatenate([np.clip(rgb, 0, 1), np.ones((h, w, 1))], axis=2).astype(np.float32)
    img.pixels.foreach_set(rgba.ravel())
    img.pack()
    return img


def image_rgba(name: str, rgba: np.ndarray) -> bpy.types.Image:
    """Like image(), with an alpha channel: an (h, w, 4) array, row 0 = bottom."""
    old = bpy.data.images.get(name)
    if old is not None:
        bpy.data.images.remove(old)
    h, w, _ = rgba.shape
    img = bpy.data.images.new(name, width=w, height=h, alpha=True)
    img.pixels.foreach_set(np.clip(rgba, 0, 1).astype(np.float32).ravel())
    img.pack()
    return img


def textured(name: str, img: bpy.types.Image, roughness: float = 0.8, metallic: float = 0.0,
             emission_strength: float = 0.0, emission_image: bpy.types.Image | None = None,
             use_alpha: bool = False) -> bpy.types.Material:
    """Principled BSDF with `img` as base colour. It glows with `img` (or a separate `emission_image`,
    black where it does not glow) when emission_strength is set. `use_alpha` takes transparency from
    img's alpha (exports as glTF alpha blend)."""
    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    for node in [n for n in nt.nodes if n.type == "TEX_IMAGE"]:
        nt.nodes.remove(node)
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = img
    tex.location = (-400, 200)
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if emission_strength:
        source = tex
        if emission_image is not None:
            source = nt.nodes.new("ShaderNodeTexImage")
            source.image = emission_image
            source.location = (-400, -100)
        nt.links.new(source.outputs["Color"], bsdf.inputs["Emission Color"])
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    if use_alpha:
        nt.links.new(tex.outputs["Alpha"], bsdf.inputs["Alpha"])
        if hasattr(mat, "surface_render_method"):
            mat.surface_render_method = "BLENDED"
    return mat
