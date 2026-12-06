"use client";

import { Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import { Color, Euler, HemisphereLight, Light, Mesh, MeshStandardMaterial, Object3D, Quaternion, Vector3 } from "three";
import { CUT_SEGMENT, DOME_PATH, DOOR_SEAT, stationAt } from "./domePath";
import { EYE, WALK_KEYS, inputFromKeys, look, nearDoor, nearRelic, step, type Room, type WalkPose } from "./walk";
import { touchWalk } from "./touchInput";
import { wakeLight, wakeShake } from "./wake";

const SRC = "/scenes/dome.glb";
const DRACO_PATH = "/draco/";
const DOOR_OPEN = (70 * Math.PI) / 180; // the secret door swings about its hinge (glTF +Y)
const SNAP_DISTANCE = 20; // farther than this, jump instead of flying
const CLICK_SLOP = 6; // px: a press that moved farther was a drag to look around, not a click
/** The camera station inside the museum room (seat_04): where walking starts. */
const ROOM_SEAT = 3;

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
  /** The relic was pressed: the room wakes (the camera shakes, the lights flicker) for WAKE_MS. */
  waking?: boolean;
  /** After the wake: the crack shows. Once walking stops (the visitor found the door), the camera turns to it. */
  cracked: boolean;
  /** The visitor goes through: the secret door swings open. */
  opening: boolean;
  /** Reduced motion: snap between stations and open the door at once. */
  calm: boolean;
  /** The visitor walks the museum room (keys and drag to look) instead of the camera following `progress`. */
  walking: boolean;
  /** The visitor moved for the first time while walking (hides the controls hint). */
  onWalked?: () => void;
  /** Walking is paused (the guardian is speaking): keys, joystick and look do nothing. */
  frozen?: boolean;
  /** The visitor came near the relic's case, or walked away again. */
  onNearRelic?: (near: boolean) => void;
  /** The visitor came near the secret door, or walked away again. */
  onNearDoor?: (near: boolean) => void;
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
        if (e.delta <= CLICK_SLOP) onPress();
      }}
      onPointerOver={() => (document.body.style.cursor = "pointer")}
      onPointerOut={() => (document.body.style.cursor = "")}
    >
      <sphereGeometry args={[size, 16, 12]} />
      <meshBasicMaterial transparent opacity={0} depthWrite={false} />
    </mesh>
  );
}

/**
 * Keys held and mouse/finger drag while walking. Read every frame by the scene; nothing re-renders.
 * Walk keys stop their default action (scrolling, moving focus) only while walking. The grab cursor and
 * `touch-action: none` are set on the page's scene wrapper (DomeScreen).
 */
function useWalkControls(enabled: boolean) {
  const gl = useThree((s) => s.gl);
  const held = useRef(new Set<string>());
  const drag = useRef({ dx: 0, dy: 0 });

  useEffect(() => {
    const keys = held.current;
    if (!enabled) {
      keys.clear();
      return;
    }
    const typing = (t: EventTarget | null) => t instanceof HTMLElement && (t.isContentEditable || /INPUT|TEXTAREA|SELECT/.test(t.tagName));
    const down = (e: KeyboardEvent) => {
      if (!WALK_KEYS.has(e.code) || typing(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
      keys.add(e.code);
      e.preventDefault();
    };
    const up = (e: KeyboardEvent) => keys.delete(e.code);
    const clear = () => keys.clear();
    const canvas = gl.domElement;
    let pointer: number | null = null;
    let last = { x: 0, y: 0 };
    const press = (e: PointerEvent) => {
      if (pointer !== null || (e.pointerType === "mouse" && e.button !== 0)) return;
      // A finger on the left half belongs to the joystick: only the right half looks around.
      if (e.pointerType === "touch" && e.clientX < window.innerWidth / 2) return;
      pointer = e.pointerId;
      last = { x: e.clientX, y: e.clientY };
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        // a pointer the browser no longer knows: keep going without capture
      }
    };
    const move = (e: PointerEvent) => {
      if (e.pointerId !== pointer) return;
      // Position differences, not `movementX`: touch pointers do not report it everywhere.
      drag.current.dx += e.clientX - last.x;
      drag.current.dy += e.clientY - last.y;
      last = { x: e.clientX, y: e.clientY };
    };
    const release = (e: PointerEvent) => {
      if (e.pointerId === pointer) pointer = null;
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", clear);
    canvas.addEventListener("pointerdown", press);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", release);
    canvas.addEventListener("pointercancel", release);
    return () => {
      keys.clear();
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", clear);
      canvas.removeEventListener("pointerdown", press);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", release);
      canvas.removeEventListener("pointercancel", release);
    };
  }, [enabled, gl]);

  return { heldRef: held, dragRef: drag };
}

function DomeModel({
  progress,
  relicActive,
  cracked,
  opening,
  calm,
  walking,
  waking = false,
  onWalked,
  frozen = false,
  onNearRelic,
  onNearDoor,
  onRelic,
  onDoor,
}: DomeSceneProps) {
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
  // The room's centre on the floor: the secret door sits on its X (dome.py: the door is centred on +Y), the
  // relic on its Z (its case is at 0°, on +X). Eye height above the floor is the room seat's height.
  const room = useMemo<Room & { floor: number }>(
    () => ({ cx: marks.secretDoor.x, cz: marks.relic.z, floor: marks.path[ROOM_SEAT].position.y - EYE }),
    [marks],
  );
  // Walking goes on after the crack opens (the visitor searches for the door); it ends when the visitor finds
  // the door, and the camera then turns to it (seat_06).
  const walkOn = walking;
  const { heldRef, dragRef } = useWalkControls(walkOn);
  const walker = useRef<WalkPose | null>(null);
  const walked = useRef(false);
  const near = useRef(false);
  const nearTheDoor = useRef(false);
  const scratch = useMemo(() => ({ position: new Vector3(), quaternion: new Quaternion() }), []);
  const hemi = useRef<HemisphereLight>(null);
  // When the wake began (clock seconds), or null when the room is not waking.
  const wakeStart = useRef<number | null>(null);
  const live = useRef<{
    crack: Object3D | null;
    crackDoor: Object3D | null;
    glows: Glow[];
    /** Every light but the crack's and the relic's own glow: these flicker while the room wakes. */
    lights: Glow[];
    door: Object3D | null;
    placed: boolean;
    inside: boolean;
  }>({
    crack: null,
    crackDoor: null,
    glows: [],
    lights: [],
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
      const own = new Set<object>();
      for (const root of [objs.crack, objs.crackDoor]) root?.traverse((n) => own.add(n));
      gltf.scene.traverse((node) => {
        if (!(node instanceof Light) || own.has(node) || node.name === "relic_glow") return;
        const base = node.intensity;
        objs.lights.push({ set: (k) => (node.intensity = base * k) });
      });
      if (hemi.current) {
        const h = hemi.current;
        const base = h.intensity;
        objs.lights.push({ set: (k) => (h.intensity = base * k) });
      }
    }

    // The room waking after the relic: flickering lights now, a shake on the camera below.
    if (waking && wakeStart.current === null) wakeStart.current = state.clock.elapsedTime;
    if (!waking) wakeStart.current = null;
    const wakeT = wakeStart.current === null ? 0 : state.clock.elapsedTime - wakeStart.current;
    const level = wakeLight(wakeT, calm);
    for (const l of objs.lights) l.set(level);

    const cam = state.camera;
    if (walkOn) {
      // Walking starts where the intro left the camera: the room seat, looking the same way.
      if (!walker.current) {
        const view = new Euler().setFromQuaternion(marks.path[ROOM_SEAT].quaternion, "YXZ");
        const at = marks.path[ROOM_SEAT].position;
        walker.current = { x: at.x, z: at.z, yaw: view.y, pitch: view.x };
      }
      const d = dragRef.current;
      // Frozen while the guardian speaks: drags made meanwhile are dropped, not saved up for later.
      let p = frozen ? walker.current : look(walker.current, d.dx, d.dy);
      d.dx = 0;
      d.dy = 0;
      const keys = inputFromKeys(heldRef.current);
      const input = frozen
        ? { forward: 0, strafe: 0, turn: 0 }
        : { forward: keys.forward + touchWalk.forward, strafe: keys.strafe + touchWalk.strafe, turn: keys.turn };
      p = step(room, p, input, Math.min(dt, 0.1));
      if (!walked.current && (input.forward || input.strafe || input.turn)) {
        walked.current = true;
        onWalked?.();
      }
      walker.current = p;
      const isNear = nearRelic(room, p.x, p.z);
      if (isNear !== near.current) {
        near.current = isNear;
        onNearRelic?.(isNear);
      }
      const isNearDoor = nearDoor(room, p.x, p.z);
      if (isNearDoor !== nearTheDoor.current) {
        nearTheDoor.current = isNearDoor;
        onNearDoor?.(isNearDoor);
      }
      cam.position.set(p.x, room.floor + EYE, p.z);
      cam.quaternion.setFromEuler(new Euler(p.pitch, p.yaw, 0, "YXZ"));
      const shake = wakeShake(wakeT, calm);
      if (shake) cam.position.add(new Vector3((Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2).multiplyScalar(shake));
      objs.inside = true;
      objs.placed = true;
    }

    // Camera (when not walking): along the path, or facing the secret door once it is found.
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
    // Crossing the dome's wall (either way) is a jump, never a flight through the stone.
    const crossed = inside !== objs.inside;
    objs.inside = inside;
    if (walkOn) {
      // The walker placed the camera above.
    } else if (!objs.placed || calm || crossed || cam.position.distanceTo(target.position) > SNAP_DISTANCE) {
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
      <hemisphereLight ref={hemi} args={["#3a4766", "#0b0d12", 0.9]} />
      <primitive object={gltf.scene} />
      {relicActive && !cracked && !waking && <HitTarget position={marks.relic} size={0.45} onPress={onRelic} />}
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
