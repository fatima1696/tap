// Camera path through keys (scene-local seconds). Pure.
import { lerp, smooth } from "./motion";
export type V3 = [number, number, number];
export type CamKey3D = { t: number; pos: V3; look: V3; fov: number };

const mix3 = (a: V3, b: V3, u: number): V3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];

/** Eased interpolation between neighbouring keys; holds the first/last key outside the range. */
export function samplePath3D(keysIn: CamKey3D[], t: number): CamKey3D {
  const keys = [...keysIn].sort((a, b) => a.t - b.t);
  if (t <= keys[0].t) return keys[0];
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1], b = keys[i];
    if (t <= b.t) {
      if (b.t - a.t < 1e-9) return b;
      const u = smooth((t - a.t) / (b.t - a.t));
      return { t, pos: mix3(a.pos, b.pos, u), look: mix3(a.look, b.look, u), fov: lerp(a.fov, b.fov, u) };
    }
  }
  return keys[keys.length - 1];
}
