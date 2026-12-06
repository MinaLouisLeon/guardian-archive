"use client";

import { Suspense, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import { Color, Light, Mesh, MeshStandardMaterial, Object3D, Quaternion, Vector3 } from "three";
import { CUT_SEGMENT, DOME_PATH, DOOR_SEAT, stationAt } from "./domePath";

const SRC = "/scenes/dome.glb";
const DRACO_PATH = "/draco/";
const DOOR_OPEN = (70 * Math.PI) / 180; // the secret door swings about its hinge (glTF +Y)
const SNAP_DISTANCE = 20; // farther than this, jump instead of flying

type Rgb = [number, number, number];
type SceneExtras = { fog_color?: Rgb; fog_near?: number; fog_far?: number; background?: Rgb };
type Pose = { position: Vector3; quaternion: Quaternion };
/** Something that glows, with its full strength, so it can be faded and restored. */
type Glow = { set: (k: number) => void };

/** The crack's glowing materials and its light (both halves), each scaled from its exported strength. */
function crackGlows(roots: (Object3D | null)[]): Glow[] {
  const glows: Glow[] = [];
  const seen = new Set<object>();
  for (const root of roots) {
    root?.traverse((node) => {
      if (node instanceof Light && !seen.has(node)) {
        seen.add(node);
        const base = node.intensity;
        glows.push({ set: (k) => (node.intensity = base * k) });
      }
      if (node instanceof Mesh) {
        for (const mat of [node.material].flat()) {
          // Only materials that really glow (plaster and wood are shared with the walls and stay as they are).
          if (mat instanceof MeshStandardMaterial && mat.emissive.getHex() !== 0 && !seen.has(mat)) {
            seen.add(mat);
            const base = mat.emissiveIntensity;
            glows.push({ set: (k) => (mat.emissiveIntensity = base * k) });
          }
        }
      }
    });
  }
  return glows;
}

export type DomeSceneProps = {
  /** 0..1 along the camera path (see domePath.ts). */
  progress: number;
  /** The camera is in the room and the relic can be pressed. */
  relicActive: boolean;
  /** The relic was pressed: the crack shows and the camera turns to the secret door. */
  cracked: boolean;
  /** The visitor goes through: the secret door swings open. */
  opening: boolean;
  /** Reduced motion: snap between stations and open the door at once. */
  calm: boolean;
  onRelic: () => void;
  onDoor: () => void;
};

function pose(root: Object3D, name: string): Pose {
  const node = root.getObjectByName(name);
  if (!node) throw new Error(`dome.glb has no node "${name}"`);
  return { position: node.getWorldPosition(new Vector3()), quaternion: node.getWorldQuaternion(new Quaternion()) };
}

/** An invisible, generous click target (the relic sits behind case glass and is small). */
function HitTarget({ position, size, onPress }: { position: Vector3; size: number; onPress: () => void }) {
  return (
    <mesh
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        onPress();
      }}
      onPointerOver={() => (document.body.style.cursor = "pointer")}
      onPointerOut={() => (document.body.style.cursor = "")}
    >
      <sphereGeometry args={[size, 16, 12]} />
      <meshBasicMaterial transparent opacity={0} depthWrite={false} />
    </mesh>
  );
}

function DomeModel({ progress, relicActive, cracked, opening, calm, onRelic, onDoor }: DomeSceneProps) {
  const gltf = useGLTF(SRC, DRACO_PATH);
  const extras = gltf.scene.userData as SceneExtras;

  // Read-only lookups; the scene graph is only changed inside useFrame below.
  const marks = useMemo(
    () => ({
      path: DOME_PATH.map((name) => pose(gltf.scene, name)),
      door: pose(gltf.scene, DOOR_SEAT),
      relic: pose(gltf.scene, "hotspot_relic").position,
      secretDoor: pose(gltf.scene, "hotspot_secret_door").position,
    }),
    [gltf],
  );
  const scratch = useMemo(() => ({ position: new Vector3(), quaternion: new Quaternion() }), []);
  const live = useRef<{
    crack: Object3D | null;
    crackDoor: Object3D | null;
    glows: Glow[];
    door: Object3D | null;
    placed: boolean;
    inside: boolean;
  }>({
    crack: null,
    crackDoor: null,
    glows: [],
    door: null,
    placed: false,
    inside: false,
  });

  useFrame((state, dt) => {
    const objs = live.current;
    if (!objs.crack) {
      objs.crack = state.scene.getObjectByName("secret_crack") ?? null;
      // The door's half of the crack is a child of the door, so it swings open with it.
      objs.crackDoor = state.scene.getObjectByName("secret_crack_door") ?? null;
      objs.door = state.scene.getObjectByName("secret_door") ?? null;
      objs.glows = crackGlows([objs.crack, objs.crackDoor]);
    }

    // Camera: along the path, or facing the secret door once the relic is pressed.
    let target: Pose;
    let inside = true;
    if (cracked) target = marks.door;
    else {
      const s = stationAt(progress, calm);
      inside = s.from > CUT_SEGMENT;
      const a = marks.path[s.from];
      const b = marks.path[s.to];
      scratch.position.copy(a.position).lerp(b.position, s.t);
      scratch.quaternion.copy(a.quaternion).slerp(b.quaternion, s.t);
      target = scratch;
    }
    const cam = state.camera;
    // Crossing the dome's wall (either way) is a jump, never a flight through the stone.
    const crossed = inside !== objs.inside;
    objs.inside = inside;
    if (!objs.placed || calm || crossed || cam.position.distanceTo(target.position) > SNAP_DISTANCE) {
      cam.position.copy(target.position);
      cam.quaternion.copy(target.quaternion);
      objs.placed = true;
    } else {
      const k = 1 - Math.exp(-dt * 4);
      cam.position.lerp(target.position, k);
      cam.quaternion.slerp(target.quaternion, k);
    }

    // The crack shows only after the relic; the door swings open when the visitor goes through.
    if (objs.crack) objs.crack.visible = cracked;
    if (objs.crackDoor) objs.crackDoor.visible = cracked;
    if (objs.door) {
      const goal = opening ? DOOR_OPEN : 0;
      objs.door.rotation.y = calm ? goal : objs.door.rotation.y + (goal - objs.door.rotation.y) * (1 - Math.exp(-dt * 3));
      // The crack's light came from behind the door: it fades as the door swings, gone once it is open.
      const glow = 1 - Math.min(1, Math.max(0, objs.door.rotation.y / DOOR_OPEN));
      for (const g of objs.glows) g.set(glow);
    }
  });

  return (
    <>
      {extras.background && <color attach="background" args={extras.background} />}
      {extras.fog_color && (
        <fog attach="fog" args={[new Color(...extras.fog_color), extras.fog_near ?? 60, extras.fog_far ?? 380]} />
      )}
      {/* Stands in for Blender's night-sky world light, which glTF does not carry. */}
      <hemisphereLight args={["#3a4766", "#0b0d12", 0.9]} />
      <primitive object={gltf.scene} />
      {relicActive && !cracked && <HitTarget position={marks.relic} size={0.45} onPress={onRelic} />}
      {cracked && !opening && <HitTarget position={marks.secretDoor} size={0.9} onPress={onDoor} />}
    </>
  );
}

/** The Saint Marc dome and the museum room under it (blender/scenes/dome.py → public/scenes/dome.glb). */
export default function DomeScene(props: DomeSceneProps) {
  return (
    <Canvas dpr={[1, 2]} camera={{ fov: 50, near: 0.1, far: 1000 }}>
      <Suspense fallback={null}>
        <DomeModel {...props} />
      </Suspense>
    </Canvas>
  );
}

useGLTF.preload(SRC, DRACO_PATH);
