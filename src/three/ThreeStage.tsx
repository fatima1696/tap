// One transparent 3D canvas per scene: lights, a camera that follows `keys`, and a slow handheld drift.
import React, { useLayoutEffect } from "react";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { samplePath3D, CamKey3D } from "../lib/camera";

const Rig: React.FC<{ keys: CamKey3D[]; drift: number }> = ({ keys, drift }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const camera = useThree((s) => s.camera) as any;
  const t = frame / fps;
  useLayoutEffect(() => {
    const k = samplePath3D(keys, t);
    const dx = drift * Math.sin(t * 0.7), dy = drift * 0.5 * Math.sin(t * 0.53 + 1);
    camera.position.set(k.pos[0] + dx, k.pos[1] + dy, k.pos[2]);
    camera.fov = k.fov;
    camera.near = 0.1;
    camera.far = 200;
    camera.lookAt(k.look[0], k.look[1], k.look[2]);
    camera.updateProjectionMatrix();
  });
  return null;
};

export const ThreeStage: React.FC<{
  keys: CamKey3D[]; lights?: "glow" | "toy"; drift?: number; children?: React.ReactNode;
}> = ({ keys, lights = "glow", drift = 0, children }) => {
  const { width, height } = useVideoConfig();
  return (
    <ThreeCanvas width={width} height={height} camera={{ fov: 40, position: [0, 0, 10], near: 0.1, far: 200 }}>
      <Rig keys={keys} drift={drift} />
      <ambientLight intensity={lights === "glow" ? 1.0 : 0.8} />
      <directionalLight position={[5, 8, 6]} intensity={lights === "glow" ? 1.6 : 1.3} />
      <pointLight position={[-4, 2, 4]} intensity={lights === "glow" ? 40 : 15} color={lights === "glow" ? "#5eead4" : "#ffffff"} />
      {children}
    </ThreeCanvas>
  );
};
