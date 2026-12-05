// Pure model of a falling stream, used to DRAW the video. Every property shown in the picture
// (flow rate constant, twice the speed -> half the area, drop size, door analogy) is checked in scripts/selftest-tap.ts.
import { lerp, smooth, hash, clamp01 } from "./motion";

/** Scene units. h = distance fallen below the spout. y = topY - h. */
export const W = { g: 4, v0: 1, r0: 0.28, topY: 6, groundY: 0.3, hm: 2.4, hb: 4.2, eps: 0.55 };
export const FALL = W.topY - W.groundY;

export const speed = (h: number) => Math.sqrt(W.v0 * W.v0 + 2 * W.g * Math.max(h, 0));            // v^2 = v0^2 + 2 g h
export const radius = (h: number) => W.r0 * Math.sqrt(W.v0 / speed(h));                           // from A v = const
export const area = (h: number) => Math.PI * radius(h) ** 2;
export const flux = (h: number) => area(h) * speed(h);                                            // must be the same at every height
export const heightForSpeed = (k: number) => ((k * k - 1) * W.v0 * W.v0) / (2 * W.g);              // height where speed = k * v0
export const tof = (h: number) => (speed(h) - W.v0) / W.g;                                        // time for a parcel to fall h
/** Distance fallen after `age` seconds (free fall from the spout speed). */
export const hAge = (age: number) => W.v0 * age + 0.5 * W.g * age * age;
export const ageForHeight = (h: number) => tof(h);

// ---- Plateau-Rayleigh breakup: surface tension turns the jet into drops
export const Rb = radius(W.hb);
export const Vb = speed(W.hb);
export const LAMBDA = 9.01 * Rb;                         // most unstable wavelength of a jet (Rayleigh): about 9 jet radii
export const TB = LAMBDA / Vb;                           // time between drops
export const DROP_R = Math.cbrt(0.75 * Rb * Rb * LAMBDA); // a drop holds one wavelength of jet: (4/3) pi R^3 = pi Rb^2 lambda
export const eps = (h: number) => W.eps * smooth((h - W.hm) / (W.hb - W.hm));
/** Radius of the jet at height h and time t. `ripple` 0..1 scales the surface-tension ripple, `morph` 0..1 goes from a uniform tube to the true profile. */
export function jetRadius(h: number, t: number, ripple = 1, morph = 1): number {
  const base = lerp(W.r0, radius(h), morph);
  return base * (1 + ripple * eps(h) * Math.sin((2 * Math.PI * (tof(h) - t)) / TB));
}
/** Colour band index: material parcels carry their band down with them, so bands stretch as the water speeds up. */
export const bandIndex = (h: number, t: number, bandT = 0.3) => Math.floor((tof(h) - t) / bandT);

const lifeFor = (h0: number, v0: number) => { let lo = 0, hi = 10; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (h0 + v0 * m + 0.5 * W.g * m * m < FALL) lo = m; else hi = m; } return hi; };
export const DROP_LIFE = lifeFor(W.hb, Vb);
export const DROP_SLOTS = Math.ceil(DROP_LIFE / TB) + 1;
export type P4 = [number, number, number, number];
const HIDDEN: P4 = [0, -99, 0, 0];
/** Drop in slot j. Drop n is born at t0 + n*TB at the breakup height and then falls freely. */
export function dropAt(j: number, t: number, t0: number): P4 {
  const cyc = DROP_SLOTS * TB, tb = t0 + j * TB;
  const n = Math.floor((t - tb) / cyc);
  if (n < 0) return HIDDEN;
  const age = t - tb - n * cyc;
  if (age > DROP_LIFE) return HIDDEN;
  const h = W.hb + Vb * age + 0.5 * W.g * age * age;
  return [0, W.topY - h, 0, DROP_R * smooth(age / 0.08)];
}
/** Seconds since slot j's drop last hit the basin (negative if none yet), and which drop it was. */
export function landedFor(j: number, t: number, t0: number): number {
  const cyc = DROP_SLOTS * TB, tb = t0 + j * TB;
  const n = Math.floor((t - tb) / cyc);
  if (n < 0) return -1;
  const age = t - tb - n * cyc;
  return age > DROP_LIFE ? age - DROP_LIFE : -1;
}

// ---- equal-volume slabs and parcels (continuity)
export const TM = 0.32;
export const PARCEL_LIFE = lifeFor(0, W.v0);
export const SLAB_SLOTS = Math.ceil(PARCEL_LIFE / TM) + 1;
/** Slab j: the water released from the spout during one TM interval. Returns [h_top, h_bottom] or null. */
export function slab(j: number, t: number, t0 = 0): [number, number] | null {
  const cyc = SLAB_SLOTS * TM;
  const m = j + SLAB_SLOTS * Math.floor((t - t0 - j * TM) / cyc);
  if (m < 0) return null;
  const a1 = t - t0 - m * TM;
  const lo = hAge(a1), hi = hAge(Math.max(a1 - TM, 0));
  if (hi > FALL) return null;
  return [hi, Math.min(lo, FALL)];
}
export const slabVolume = (hi: number, lo: number) => { const mid = (hi + lo) / 2; return Math.PI * radius(mid) ** 2 * (lo - hi); };
/** Parcel boundary k (marker dots) fallen distance at time t, or null. */
export function parcelH(k: number, t: number, t0: number): number | null {
  const cyc = SLAB_SLOTS * TM;
  const m = k + SLAB_SLOTS * Math.floor((t - t0 - k * TM) / cyc);
  if (m < 0) return null;
  const h = hAge(t - t0 - m * TM);
  return h > FALL ? null : h;
}
/** 0..1 flash while a parcel boundary crosses the gate at height hg (same frequency at every gate). */
export const gateFlash = (t: number, hg: number, t0 = 0) => {
  const ph = ((((t - t0 - tof(hg)) % TM) + TM) % TM) / TM;
  return Math.max(0, 1 - ph * 5);
};

// ---- the doorway analogy (top view: people walk toward -z through a door at z = 0)
export const DOOR = { LEN: 9, T: 1.5, slow: 1, fast: 2 };
export const spacing = (v: number) => v * DOOR.T;
export const personCount = (v: number) => Math.round(DOOR.LEN / spacing(v));
export const personZ = (lane: "slow" | "fast", i: number, t: number) => {
  const v = DOOR[lane], s = spacing(v);
  return DOOR.LEN / 2 - ((((i * s + v * t) % DOOR.LEN) + DOOR.LEN) % DOOR.LEN);
};
/** Times (>= 0) at which people of a lane cross the door line, up to tMax. */
export function doorPasses(lane: "slow" | "fast", tMax: number): number[] {
  const v = DOOR[lane], s = spacing(v), out: number[] = [];
  for (let i = 0; i < personCount(v); i++) for (let n = 0; n < 40; n++) {
    const t = (DOOR.LEN / 2 - i * s + n * DOOR.LEN) / v;
    if (t >= 0 && t <= tMax) out.push(t);
  }
  return out.sort((a, b) => a - b);
}

export const hashN = hash;
export const clampN = clamp01;
