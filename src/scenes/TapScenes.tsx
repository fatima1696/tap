// Seven scenes for "Why a stream of water gets thinner". Timing comes from lib/tapEvents `beats`, the same
// numbers that generate the sound cues, so picture and sound stay locked together.
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeStage } from "../three/ThreeStage";
import type { CamKey3D } from "../lib/camera";
import type { SceneProps } from "../lib/types";
import { Backdrop, Vignette, Flash } from "../components/TapFx";
import { Particles, Slices, Stream, Faucet, Basin, Ring, Gauge, Arrow, Drops, Slabs } from "../three/TapParts";
import { beats, events as sceneEvents } from "../lib/tapEvents";
import { estimateTimes, sceneSpans } from "../lib/tapPlan";
import { overshoot, ramp, pulse, lerp, hash } from "../lib/motion";
import { W, FALL, radius, speed, hAge, parcelH, gateFlash, DOOR, personCount, personZ, TM, heightForSpeed } from "../lib/tap";

const FALLBACK = (() => { const { starts, total } = estimateTimes(); return sceneSpans(starts, total); })();
function useBeats(id: string, params: any) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const fb = FALLBACK.find((s) => s.id === id)!;
  const marks: number[] = params?.marks?.length ? params.marks : fb.marks;
  const L: number = params?.len ?? fb.len;
  return { t: frame / fps, B: beats(id, marks, L), L };
}

// Exposed so scripts/make-cues-tap.ts and the density audit read the same events as the animation.
export const events = sceneEvents;

const Frame: React.FC<{ t: number; keys: CamKey3D[]; fx?: React.ReactNode; children: React.ReactNode }> = ({ t, keys, fx, children }) => (
  <AbsoluteFill>
    <Backdrop t={t} />
    <ThreeStage keys={keys} lights="glow" drift={0.3}>{children}</ThreeStage>
    {fx}
    <Vignette />
  </AbsoluteFill>
);

/** Floating sparkles (atmosphere layer). */
const Sparkles: React.FC<{ t: number }> = ({ t }) => (
  <Particles count={60} color="#bae6fd" opacity={0.45}
    fn={(i) => [(hash(i) - 0.5) * 7, ((hash(i + 99) + t * 0.04) % 1) * 7, -1.5 + (hash(i + 33) - 0.5) * 3, 0.02 + 0.015 * hash(i + 5)]} />
);
const H_THICK = 0.45, H_THIN = 3.4;          // gauge heights: near the spout / lower down
const yAt = (h: number) => W.topY - h;

// ------------------------------------------------------------------ 1. hook
export const HOOK_KEY0: CamKey3D = { t: 0, pos: [0, 3.2, 10], look: [0, 3.2, 0], fov: 38 };
export const WaterHook: React.FC<SceneProps> = ({ params }) => {
  const { t, B, L } = useBeats("hook", params);
  const keys: CamKey3D[] = [
    HOOK_KEY0,
    { t: B.flowOn + 1.4, pos: [0.6, 3.4, 9.2], look: [0, 3.2, 0], fov: 38 },
    { t: L, pos: [0, 3.2, 9.6], look: [0, 3.2, 0], fov: 38 },
  ];
  return (
    <Frame t={t} keys={keys} fx={<Flash t={t} at={B.gaugeBot} peak={0.25} />}>
      <Faucet scale={overshoot(t, B.tapIn, 0.6)} />
      <Basin />
      <Stream t={t} front={hAge(Math.max(0, t - B.flowOn))} />
      <Gauge h={H_THICK} scale={overshoot(t, B.gaugeTop, 0.5)} />
      <Gauge h={H_THIN} scale={overshoot(t, B.gaugeBot, 0.5)} />
      <Sparkles t={t} />
    </Frame>
  );
};

// ------------------------------------------------------------------ 2. thick near the spout, narrow lower down
export const WaterTap: React.FC<SceneProps> = ({ params }) => {
  const { t, B, L } = useBeats("tap", params);
  const keys: CamKey3D[] = [
    { t: 0, pos: [0, 5.3, 5], look: [0, 5.1, 0], fov: 34 },
    { t: B.pan - 0.3, pos: [0.2, 5.0, 4.6], look: [0, 4.9, 0], fov: 34 },
    { t: B.pan + 0.5, pos: [0, 2.6, 4.6], look: [0, 2.6, 0], fov: 34 },
    { t: L, pos: [0, 2.4, 4.4], look: [0, 2.4, 0], fov: 34 },
  ];
  const wiggle = (at: number) => 1 + 0.12 * pulse(t, at, 0.5);
  return (
    <Frame t={t} keys={keys} fx={<Flash t={t} at={B.narrow} peak={0.2} />}>
      <Faucet />
      <Stream t={t} />
      <Gauge h={H_THICK} scale={overshoot(t, B.gaugeA, 0.5) * wiggle(B.sw1)} />
      <Gauge h={H_THIN} scale={overshoot(t, B.gaugeB, 0.5)} color="#fb7185" />
      <Sparkles t={t} />
    </Frame>
  );
};

// ------------------------------------------------------------------ 3. gravity pulls; each part speeds up
export const WaterGravity: React.FC<SceneProps> = ({ params }) => {
  const { t, B, L } = useBeats("gravity", params);
  const keys: CamKey3D[] = [
    { t: 0, pos: [1.2, 3.0, 8.5], look: [0, 3, 0], fov: 38 },
    { t: B.whip, pos: [0.4, 3.2, 8.0], look: [0, 3.1, 0], fov: 38 },
    { t: L, pos: [0, 3.2, 8.4], look: [0, 3.1, 0], fov: 38 },
  ];
  const parcels = Array.from({ length: 6 }, (_, k) => ({ k, h: parcelH(k, t, B.release) }));
  return (
    <Frame t={t} keys={keys} fx={<Flash t={t} at={B.pull} peak={0.25} />}>
      <Faucet />
      <Basin />
      <Stream t={t} opacity={0.4} />
      {[0, 1, 2].map((i) => (
        <Arrow key={i} len={1.4 * overshoot(t, B.arrow0 + B.arrowGap * i, 0.6) * (1 + 0.1 * pulse(t, B.pull, 0.5))} color="#fb7185" w={0.06}
          pos={[-1.5 + 0.0, 5.2 - 0.0 - i * 1.5, 0]} rot={[0, 0, -Math.PI / 2]} />
      ))}
      <Particles count={6} color="#fde047" opacity={1} fn={(k) => { const h = parcels[k].h; return h === null ? [0, -99, 0, 0] : [0, yAt(h), 0.12, 0.07]; }} />
      {parcels.map(({ k, h }) => h === null ? null : (
        <Arrow key={k} len={0.12 * speed(h) * ramp(t, B.release, B.release + 0.4)} color="#22d3ee" w={0.035} pos={[0.55, yAt(h), 0.1]} rot={[0, 0, -Math.PI / 2]} />
      ))}
      <Sparkles t={t} />
    </Frame>
  );
};

// ------------------------------------------------------------------ 4. the same amount passes every point each second
export const WaterFlux: React.FC<SceneProps> = ({ params }) => {
  const { t, B, L } = useBeats("flux", params);
  const keys: CamKey3D[] = [
    { t: 0, pos: [-1, 3.2, 9], look: [0, 3.1, 0], fov: 38 },
    { t: B.gates, pos: [0.8, 3.3, 8], look: [0, 3.1, 0], fov: 38 },
    { t: L, pos: [0, 3.2, 8.4], look: [0, 3.1, 0], fov: 38 },
  ];
  return (
    <Frame t={t} keys={keys} fx={<Flash t={t} at={B.equal} peak={0.3} />}>
      <Faucet />
      <Basin />
      <Stream t={t} opacity={0.18} />
      <Slabs t={t} t0={B.slab0} />
      {[1.0, 2.4, 3.8].map((hg) => (
        <Ring key={hg} pos={[0, yAt(hg), 0]} r={radius(hg) * 1.5 + 0.1}
          scale={ramp(t, B.gates - 0.3, B.gates) * (1 + 0.45 * gateFlash(t, hg, B.slab0))} />
      ))}
      <Sparkles t={t} />
    </Frame>
  );
};

// ------------------------------------------------------------------ 5. people through a doorway (top view)
export const WaterDoor: React.FC<SceneProps> = ({ params }) => {
  const { t, B, L } = useBeats("door", params);
  const nSlow = personCount(DOOR.slow), n = nSlow + personCount(DOOR.fast);
  const toWater = ramp(t, B.swapWater, B.swapWater + 0.8);
  const wall = overshoot(t, B.wall, 0.6);
  const flash = (off: number) => Math.max(0, 1 - (((((t - off) % DOOR.T) + DOOR.T) % DOOR.T) / DOOR.T) * 6);
  const keys: CamKey3D[] = [
    { t: 0, pos: [0, 10, 2.4], look: [0, 0, 0.3], fov: 40 },
    { t: B.fastOn, pos: [0.5, 9, 2.6], look: [0.3, 0, 0.3], fov: 40 },
    { t: L, pos: [0, 10, 2.4], look: [0, 0, 0.3], fov: 40 },
  ];
  return (
    <Frame t={t} keys={keys} fx={<Flash t={t} at={B.same} peak={0.3} />}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}><planeGeometry args={[9, 12]} /><meshStandardMaterial color="#0f2a3d" /></mesh>
      {[-1.1, 1.1].map((x) => (
        <mesh key={x} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.005, 0]}><planeGeometry args={[1.2, DOOR.LEN]} /><meshBasicMaterial color={x < 0 ? "#1d3b57" : "#24527a"} transparent opacity={0.8} /></mesh>
      ))}
      <group scale={[1, Math.max(wall, 1e-3), 1]}>
        {[-2.45, 0, 2.45].map((x, i) => (
          <mesh key={i} position={[x, 0.25, 0]}><boxGeometry args={[i === 1 ? 1.0 : 1.5, 0.5, 0.3]} /><meshStandardMaterial color="#475569" /></mesh>
        ))}
      </group>
      <Ring pos={[-1.1, 0.03, 0]} r={0.55} scale={wall * (1 + 0.4 * flash(0))} />
      <Ring pos={[1.1, 0.03, 0]} r={0.55} scale={wall * (1 + 0.4 * flash(0.75))} color="#fb7185" />
      <Slices count={n} opacity={0.95}
        fn={(i) => { const slow = i < nSlow; const lane = slow ? "slow" : "fast"; return [slow ? -1.1 : 1.1, 0.07, personZ(lane, slow ? i : i - nSlow, t), lerp(0.2, 0.15, toWater), 0.14]; }}
        colorFn={() => [lerp(1.0, 0.3, toWater), lerp(0.62, 0.79, toWater), lerp(0.2, 0.94, toWater)]} />
    </Frame>
  );
};

// ------------------------------------------------------------------ 6. twice the speed, half the cross-section; the stream narrows
export const WaterSpeed: React.FC<SceneProps> = ({ params }) => {
  const { t, B, L } = useBeats("speed", params);
  const morph = ramp(t, B.morph, B.morph + B.morphDur);
  const rA = 2.2 * W.r0, rB = rA * Math.SQRT1_2;                        // discs drawn 2.2x so you can see them; B has exactly half the area of A
  const keys: CamKey3D[] = [
    { t: 0, pos: [0, 3.9, 7.5], look: [0, 3.9, 0], fov: 38 },
    { t: B.whip, pos: [0.3, 3.6, 8], look: [0, 3.3, 0], fov: 38 },
    { t: L, pos: [0, 3.4, 8.4], look: [0, 3.2, 0], fov: 38 },
  ];
  const hB = heightForSpeed(2);
  return (
    <Frame t={t} keys={keys} fx={<Flash t={t} at={B.half} peak={0.25} />}>
      <Faucet />
      <Basin />
      <Stream t={t} morph={morph} opacity={0.75} />
      <Ring pos={[0, yAt(0), 0.5]} r={0.2} scale={overshoot(t, B.num2, 0.5) * (1 - morph)} rot={[0, 0, 0]} />
      <Ring pos={[0, yAt(hB), 0.5]} r={0.2} scale={overshoot(t, B.discB, 0.5) * (1 - morph)} rot={[0, 0, 0]} color="#fb7185" />
      <group position={[0, 4.6, 1.6]}>
        <mesh scale={Math.max(overshoot(t, B.num2, 0.6), 1e-3) * rA}><circleGeometry args={[1, 48]} /><meshBasicMaterial color="#4cc9f0" transparent opacity={0.25} /></mesh>
        <Ring pos={[0, 0, 0.01]} r={rA} scale={overshoot(t, B.num2, 0.6)} rot={[0, 0, 0]} tube={0.04} />
        <mesh position={[0, 0, 0.02]} scale={Math.max(overshoot(t, B.discB, 0.6), 1e-3) * rB * (1 + 0.06 * pulse(t, B.half, 0.5))}><circleGeometry args={[1, 48]} /><meshBasicMaterial color="#4cc9f0" transparent opacity={0.95} /></mesh>
      </group>
      <Sparkles t={t} />
    </Frame>
  );
};

// ------------------------------------------------------------------ 7. surface tension pulls the stream into drops (loops to the hook)
export const WaterDrops: React.FC<SceneProps> = ({ params }) => {
  const { t, B, L } = useBeats("drops", params);
  const ripple = ramp(t, B.ripple0, B.ripple0 + B.rippleDur);
  const keys: CamKey3D[] = [
    { t: 0, pos: [0, 3.2, 8.5], look: [0, 3.2, 0], fov: 38 },
    { t: B.count, pos: [0.3, 2.6, 5.5], look: [0, 2.4, 0], fov: 34 },
    { t: B.land, pos: [0, 1.6, 5.2], look: [0, 1.4, 0], fov: 34 },
    { t: L, pos: HOOK_KEY0.pos, look: HOOK_KEY0.look, fov: HOOK_KEY0.fov },   // returns to the video's first key
  ];
  return (
    <Frame t={t} keys={keys} fx={<Flash t={t} at={B.t0} peak={0.25} />}>
      <Faucet />
      <Basin />
      <Stream t={t} ripple={ripple} front={t < B.t0 ? FALL : W.hb} />
      <Drops t={t} t0={B.t0} />
      <Sparkles t={t} />
    </Frame>
  );
};
