// Reusable 3D pieces for the falling-water video. Every prop is a function of scene time `t`.
import React, { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { W, FALL, P4, jetRadius, bandIndex, dropAt, DROP_SLOTS, landedFor, slab, SLAB_SLOTS, radius } from "../lib/tap";

/** One InstancedMesh of small spheres. fn(i) -> [x, y, z, radius]. */
export const Particles: React.FC<{ count: number; fn: (i: number) => P4; color?: string; opacity?: number }> = ({ count, fn, color = "#ffffff", opacity = 0.9 }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    for (let i = 0; i < count; i++) {
      const [x, y, z, s] = fn(i);
      dummy.position.set(x, y, z);
      dummy.scale.setScalar(Math.max(s, 1e-4));
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[undefined as any, undefined as any, count]} frustumCulled={false}>
      <sphereGeometry args={[1, 12, 12]} />
      <meshBasicMaterial color={color} transparent opacity={opacity} depthWrite={false} />
    </instancedMesh>
  );
};

export type Slice = [number, number, number, number, number];   // x, y, z, radius, height
/** One InstancedMesh of upright cylinders. fn(i) -> [x, y, z, radius, height]; colorFn(i) -> [r, g, b] (0..1). */
export const Slices: React.FC<{
  count: number; fn: (i: number) => Slice; colorFn?: (i: number) => [number, number, number]; color?: string; opacity?: number;
}> = ({ count, fn, colorFn, color = "#4cc9f0", opacity = 0.9 }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const col = useMemo(() => new THREE.Color(), []);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    for (let i = 0; i < count; i++) {
      const [x, y, z, r, h] = fn(i);
      dummy.position.set(x, y, z);
      dummy.scale.set(Math.max(r, 1e-4), Math.max(h, 1e-4), Math.max(r, 1e-4));
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
      if (colorFn) { const c = colorFn(i); col.setRGB(c[0], c[1], c[2]); m.setColorAt(i, col); }
    }
    m.instanceMatrix.needsUpdate = true;
    if (colorFn && m.instanceColor) m.instanceColor.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[undefined as any, undefined as any, count]} frustumCulled={false}>
      <cylinderGeometry args={[1, 1, 1, 24, 1, false]} />
      <meshStandardMaterial color={colorFn ? "#ffffff" : color} transparent opacity={opacity} roughness={0.25} />
    </instancedMesh>
  );
};

const SLICES = 150;
/** The falling stream: slices whose radius is the physical profile. `front` = how far down the water has reached. */
export const Stream: React.FC<{ t: number; front?: number; morph?: number; ripple?: number; opacity?: number }> = ({ t, front = FALL, morph = 1, ripple = 0, opacity = 0.92 }) => {
  const dh = FALL / SLICES;
  return (
    <Slices count={SLICES} opacity={opacity}
      fn={(i) => { const h = (i + 0.5) * dh; return h > front ? [0, -99, 0, 0, 0] : [0, W.topY - h, 0, jetRadius(h, t, ripple, morph), dh * 1.25]; }}
      colorFn={(i) => (bandIndex((i + 0.5) * dh, t) % 2 === 0 ? [0.3, 0.79, 0.94] : [0.17, 0.58, 0.82])} />
  );
};

export const Faucet: React.FC<{ scale?: number }> = ({ scale = 1 }) => (
  <group scale={Math.max(scale, 1e-3)} position={[0, W.topY, 0]}>
    <mesh position={[-0.7, 0.42, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.2, 0.2, 1.5, 24]} /><meshStandardMaterial color="#cbd5e1" metalness={0.6} roughness={0.3} /></mesh>
    <mesh position={[0, 0.2, 0]}><cylinderGeometry args={[W.r0 * 1.25, W.r0 * 1.35, 0.5, 24]} /><meshStandardMaterial color="#cbd5e1" metalness={0.6} roughness={0.3} /></mesh>
    <mesh position={[-0.9, 0.78, 0]}><boxGeometry args={[0.1, 0.3, 0.1]} /><meshStandardMaterial color="#fb7185" /></mesh>
  </group>
);

export const Basin: React.FC = () => (
  <group>
    <mesh position={[0, W.groundY / 2 - 0.02, 0]}><cylinderGeometry args={[1.6, 1.45, W.groundY, 40]} /><meshStandardMaterial color="#334155" roughness={0.7} /></mesh>
    <mesh position={[0, W.groundY + 0.001, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[1.45, 40]} /><meshBasicMaterial color="#4cc9f0" transparent opacity={0.55} /></mesh>
  </group>
);

export const Ring: React.FC<{ pos: [number, number, number]; r: number; scale: number; color?: string; rot?: [number, number, number]; tube?: number }> = ({
  pos, r, scale, color = "#fde047", rot = [-Math.PI / 2, 0, 0], tube = 0.09,
}) => (scale < 0.01 ? null : (
  <mesh position={pos} rotation={rot} scale={scale}><torusGeometry args={[r, r * tube, 8, 44]} /><meshBasicMaterial color={color} /></mesh>
));

/** Horizontal width gauge across the stream at fall height h. */
export const Gauge: React.FC<{ h: number; scale: number; color?: string }> = ({ h, scale, color = "#fde047" }) => {
  const hw = radius(h);
  return (
    <group position={[0, W.topY - h, 0.5]} scale={[Math.max(scale, 1e-3), Math.max(scale, 1e-3), 1]}>
      <mesh><boxGeometry args={[hw * 2, 0.025, 0.02]} /><meshBasicMaterial color={color} /></mesh>
      <mesh position={[-hw, 0, 0]}><boxGeometry args={[0.03, 0.2, 0.02]} /><meshBasicMaterial color={color} /></mesh>
      <mesh position={[hw, 0, 0]}><boxGeometry args={[0.03, 0.2, 0.02]} /><meshBasicMaterial color={color} /></mesh>
    </group>
  );
};

/** Arrow along +x; rotate the wrapper to aim it. */
export const Arrow: React.FC<{ len: number; color?: string; w?: number; pos?: [number, number, number]; rot?: [number, number, number] }> = ({ len, color = "#fb7185", w = 0.05, pos = [0, 0, 0], rot = [0, 0, 0] }) => {
  if (len < 0.02) return null;
  const head = Math.min(0.28, len * 0.45), shaft = Math.max(len - head, 0.001);
  return (
    <group position={pos} rotation={rot}>
      <mesh position={[shaft / 2, 0, 0]} rotation={[0, 0, -Math.PI / 2]}><cylinderGeometry args={[w, w, shaft, 12]} /><meshBasicMaterial color={color} /></mesh>
      <mesh position={[shaft + head / 2, 0, 0]} rotation={[0, 0, -Math.PI / 2]}><coneGeometry args={[w * 2.4, head, 14]} /><meshBasicMaterial color={color} /></mesh>
    </group>
  );
};

/** Drops after breakup plus the ripples they make in the basin. */
export const Drops: React.FC<{ t: number; t0: number }> = ({ t, t0 }) => (
  <group>
    <Particles count={DROP_SLOTS} color="#7dd3fc" opacity={0.95} fn={(j) => dropAt(j, t, t0)} />
    {Array.from({ length: DROP_SLOTS }, (_, j) => {
      const s = landedFor(j, t, t0);
      return s >= 0 && s < 0.5 ? <Ring key={j} pos={[0, W.groundY + 0.02, 0]} r={0.15 + s * 1.5} scale={1 - s / 0.5} color="#e0f2fe" tube={0.05} /> : null;
    })}
  </group>
);

/** Equal-volume slabs of water (released during equal time intervals). */
export const Slabs: React.FC<{ t: number; t0: number }> = ({ t, t0 }) => (
  <Slices count={SLAB_SLOTS} opacity={0.95}
    fn={(j) => { const s = slab(j, t, t0); if (!s) return [0, -99, 0, 0, 0]; const mid = (s[0] + s[1]) / 2; return [0, W.topY - mid, 0, radius(mid) * 1.04, (s[1] - s[0]) * 0.93]; }}
    colorFn={(j) => (j % 2 === 0 ? [0.99, 0.82, 0.28] : [0.3, 0.79, 0.94])} />
);
