import { Model3D } from "@mihawk-solutions/sidekick-avatars/r3f";

/**
 * The guardian's avatar: the owner's AI-generated model (img-ref/guardian-mascot/base_basic_shaded.glb),
 * lightened and framed by blender/characters/guardian.py and exported by `pnpm scenes guardian` to
 * public/sidekick/. Its size on screen is set in app/globals.css (--sidekick-size).
 *
 * For now the model has Sidekick's required nodes and shape keys only as placeholders (no expressions,
 * no gaze, no loop): it shows and turns with Sidekick's head motion. No React here, so this module can
 * be imported anywhere.
 */
export const guardianAvatar = Model3D({
  src: "/sidekick/guardian.glb",
  fallback: { default: "/sidekick/guardian.webp" },
  // The GLB is Draco-compressed; the decoder is self-hosted next to the scenes' one.
  draco: "/draco/",
  moods: {
    // docs/02-story-map.md: the guardian is saddened by every hole and worried by every plant.
    sad: { lid_half: 0.7, brow_up: 0.35 },
    worried: { brow_up: 0.8, lid_half: 0.25, surprised: 0.15 },
  },
});
