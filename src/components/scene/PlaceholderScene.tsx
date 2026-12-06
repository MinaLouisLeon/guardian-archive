"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import { Vector3 } from "three";
import type { MemoryKind } from "@/engine/types";

const COLORS: Record<MemoryKind, string> = { place: "#c9a66b", person: "#7fa6c9", feeling: "#c98fa6" };
const SPACING = 6;

type Props = {
  /** Number of camera stations; one cube each, spaced along X. */
  stations: number;
  /** Station the camera is at. */
  index: number;
  kind: MemoryKind;
  /** Hotspots, as cubes in front of their station. */
  hotspots: { id: string; station: number }[];
  onHotspot: (id: string) => void;
};

function Rig({ index }: { index: number }) {
  const target = useMemo(() => new Vector3(), []);
  useFrame((state, dt) => {
    target.set(index * SPACING, 1.6, 6);
    state.camera.position.lerp(target, Math.min(1, dt * 3));
    state.camera.lookAt(state.camera.position.x, 1, 0);
  });
  return null;
}

/** M1 stand-in for a Blender scene: one cube per station, one small cube per hotspot. */
export default function PlaceholderScene({ stations, index, kind, hotspots, onHotspot }: Props) {
  return (
    <Canvas dpr={[1, 2]} camera={{ fov: 45, position: [0, 1.6, 6] }}>
      <color attach="background" args={["#0b0d12"]} />
      <fog attach="fog" args={["#0b0d12", 6, 22]} />
      <ambientLight intensity={0.5} />
      <directionalLight position={[3, 6, 4]} intensity={1.6} color="#ffd9a0" />
      <Rig index={index} />
      {Array.from({ length: stations }, (_, i) => (
        <mesh key={i} position={[i * SPACING, 1, 0]}>
          <boxGeometry args={[2, 2, 2]} />
          <meshStandardMaterial color={COLORS[kind]} />
        </mesh>
      ))}
      {hotspots.map((h, i) => (
        <mesh
          key={h.id}
          position={[(h.station - 1) * SPACING + 1.8 + i * 0.4, 0.5, 2]}
          onClick={() => onHotspot(h.id)}
          onPointerOver={() => (document.body.style.cursor = "pointer")}
          onPointerOut={() => (document.body.style.cursor = "")}
        >
          <boxGeometry args={[0.5, 0.5, 0.5]} />
          <meshStandardMaterial color="#ffe9a8" emissive="#ffcc55" emissiveIntensity={0.9} />
        </mesh>
      ))}
    </Canvas>
  );
}
