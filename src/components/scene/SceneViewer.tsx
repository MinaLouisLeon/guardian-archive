"use client";

import { Suspense, useMemo } from "react";
import { Canvas } from "@react-three/fiber";
import { PerspectiveCamera, useGLTF } from "@react-three/drei";
import { Color, Quaternion, Vector3 } from "three";

const DRACO_PATH = "/draco/";

type Rgb = [number, number, number];

type SceneExtras = {
  fog_color?: Rgb;
  fog_near?: number;
  fog_far?: number;
  background?: Rgb;
};

type Props = {
  /** URL of a GLB in public/scenes/. */
  src: string;
  /** Name of the seat_XX empty to view from. */
  seat?: string;
};

function SceneModel({ src, seat = "seat_01" }: Props) {
  const gltf = useGLTF(src, DRACO_PATH);

  // Fog and background come from the Blender scene's custom properties (glTF scene extras).
  const extras = gltf.scene.userData as SceneExtras;

  // Seats are exported looking down -Z with +Y up, so the pose maps straight onto the camera.
  const pose = useMemo(() => {
    const station = gltf.scene.getObjectByName(seat);
    if (!station) return null;
    return {
      position: station.getWorldPosition(new Vector3()),
      quaternion: station.getWorldQuaternion(new Quaternion()),
    };
  }, [gltf, seat]);

  return (
    <>
      {extras.background && <color attach="background" args={extras.background} />}
      {extras.fog_color && (
        <fog attach="fog" args={[new Color(...extras.fog_color), extras.fog_near ?? 4, extras.fog_far ?? 30]} />
      )}
      {pose && (
        <PerspectiveCamera makeDefault fov={45} near={0.1} far={200} position={pose.position} quaternion={pose.quaternion} />
      )}
      <primitive object={gltf.scene} />
    </>
  );
}

export default function SceneViewer({ src, seat }: Props) {
  return (
    <Canvas dpr={[1, 2]}>
      <Suspense fallback={null}>
        <SceneModel src={src} seat={seat} />
      </Suspense>
    </Canvas>
  );
}
