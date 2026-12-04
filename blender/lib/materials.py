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


def assign(obj: bpy.types.Object, mat: bpy.types.Material) -> None:
    obj.data.materials.clear()
    obj.data.materials.append(mat)
