"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import { Vector3 } from "three";

type Props = {
  /** 0 = high above Shatby, 1 = inside the museum room facing the wall. */
  progress: number;
  /** The glowing relic was pressed: a crack opens in the wall. */
  cracked: boolean;
  onRelic: () => void;
};

function Rig({ progress }: { progress: number }) {
  const pos = useMemo(() => new Vector3(), []);
  const look = useMemo(() => new Vector3(), []);
  useFrame((state, dt) => {
    // Descend from above the dome (p 0 → 0.5), then move into the room (p 0.5 → 1).
    const p = progress;
    if (p < 0.5) pos.set(0, 30 - p * 2 * 22, 24 - p * 2 * 8);
    else pos.set(0, 8 - (p - 0.5) * 2 * 6.5, 16 - (p - 0.5) * 2 * 10);
    look.set(0, p < 0.5 ? 6 : 1.5, 0);
    state.camera.position.lerp(pos, Math.min(1, dt * 3));
    state.camera.lookAt(look);
  });
  return null;
}

/** M2 placeholder for the Blender dome scene: a dome, a museum room, a glowing relic, a secret door. */
export default function DomeScene({ progress, cracked, onRelic }: Props) {
  return (
    <Canvas dpr={[1, 2]} camera={{ fov: 45, position: [0, 30, 24] }}>
      <color attach="background" args={["#05070d"]} />
      <fog attach="fog" args={["#05070d", 20, 70]} />
      <ambientLight intensity={0.35} />
      <directionalLight position={[-8, 20, 6]} intensity={1.2} color="#9db7ff" />
      <pointLight position={[0, 3, 3]} intensity={30} color="#ffcf8a" />
      <Rig progress={progress} />

      {/* Street and a few warm lights. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[120, 120]} />
        <meshStandardMaterial color="#0d1018" />
      </mesh>
      {[-14, -7, 7, 14].map((x) => (
        <mesh key={x} position={[x, 0.5, 14]}>
          <boxGeometry args={[0.3, 1, 0.3]} />
          <meshStandardMaterial color="#ffcf8a" emissive="#ffb347" emissiveIntensity={1.5} />
        </mesh>
      ))}

      {/* The dome on a drum. */}
      <mesh position={[0, 3, 0]}>
        <cylinderGeometry args={[7, 7, 6, 32]} />
        <meshStandardMaterial color="#8d8576" />
      </mesh>
      <mesh position={[0, 6, 0]}>
        <sphereGeometry args={[7, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#a39b88" />
      </mesh>

      {/* Museum room, in front of the dome: cases, one relic glowing, a wall that cracks. */}
      <group position={[0, 0, 4]}>
        <mesh position={[0, 1.5, -2.5]}>
          <boxGeometry args={[9, 3, 0.3]} />
          <meshStandardMaterial color="#5a5448" />
        </mesh>
        {[-3, 0, 3].map((x) => (
          <mesh key={x} position={[x, 0.5, -1]}>
            <boxGeometry args={[1.4, 1, 0.8]} />
            <meshStandardMaterial color="#2a2f3a" />
          </mesh>
        ))}
        <mesh
          position={[3, 1.3, -1]}
          onClick={onRelic}
          onPointerOver={() => (document.body.style.cursor = "pointer")}
          onPointerOut={() => (document.body.style.cursor = "")}
        >
          <boxGeometry args={[0.4, 0.4, 0.4]} />
          <meshStandardMaterial color="#ffe9a8" emissive="#ffcc55" emissiveIntensity={1.4} />
        </mesh>
        {cracked && (
          <mesh position={[-1.5, 1.2, -2.3]}>
            <boxGeometry args={[0.35, 2.4, 0.12]} />
            <meshStandardMaterial color="#ffe9a8" emissive="#ffcc55" emissiveIntensity={2} />
          </mesh>
        )}
      </group>
    </Canvas>
  );
}
