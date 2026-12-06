"""Shared materials for the soft "memory" look (not photoreal)."""

import bpy


def solid(name: str, color: tuple[float, float, float], roughness: float = 0.8) -> bpy.types.Material:
    """A plain Principled BSDF material; reused if it already exists."""
    mat = bpy.data.materials.get(name)
    if mat is None:
        mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    return mat


def emissive(name: str, color: tuple[float, float, float], strength: float = 4.0) -> bpy.types.Material:
    """A glowing material (lit windows, lamps). Exports as glTF emissive + emissive_strength."""
    mat = solid(name, color, roughness=0.6)
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Emission Color"].default_value = (*color, 1.0)
    bsdf.inputs["Emission Strength"].default_value = strength
    return mat


def glass(name: str, color: tuple[float, float, float] = (0.8, 0.88, 0.9), alpha: float = 0.18) -> bpy.types.Material:
    """See-through glass (display cases). Exports as glTF alpha blend."""
    mat = solid(name, color, roughness=0.05)
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Alpha"].default_value = alpha
    if hasattr(mat, "surface_render_method"):
        mat.surface_render_method = "BLENDED"
    return mat


def assign(obj: bpy.types.Object, mat: bpy.types.Material) -> None:
    obj.data.materials.clear()
    obj.data.materials.append(mat)
