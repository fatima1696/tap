// Pure motion helpers (no Remotion / Three / React imports).
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const smooth = (x: number) => { const k = clamp01(x); return k * k * (3 - 2 * k); };
export const ramp = (t: number, a: number, b: number) => smooth((t - a) / (b - a));

/** 0 -> 1 with an ease-out-back overshoot: peaks at about 1 + amp, settles to exactly 1. */
export const overshoot = (t: number, start: number, dur = 0.8, amp = 0.08) => {
  const k = clamp01((t - start) / dur);
  if (k <= 0) return 0;
  if (k >= 1) return 1;
  const c1 = 1.70158 * (amp / 0.1);          // c1 = 1.70158 gives the classic ~10 % overshoot
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2);
};

/** i-th item of a group, each delayed by `gap` seconds. */
export const stagger = (t: number, start: number, i: number, gap = 0.09, dur = 0.7) =>
  overshoot(t, start + i * gap, dur);

/** Always-on breathing so a "static" object is never static. */
export const idleBob = (t: number, amp = 0.05, hz = 0.7, phase = 0) =>
  amp * Math.sin((t + phase) * Math.PI * 2 * hz);

/** 0 -> 1 -> 0 over dur, for emphasis on a beat. */
export const pulse = (t: number, at: number, dur = 0.35) => {
  const k = (t - at) / dur;
  return k < 0 || k > 1 ? 0 : Math.sin(k * Math.PI);
};

/** Deterministic camera shake. Zero outside its window. Pass remotion's `random` as rnd. */
export const shake = (
  frame: number, startF: number, durF: number, amp: number, rnd: (s: string) => number,
): readonly [number, number] => {
  const k = (frame - startF) / durF;
  if (k < 0 || k > 1) return [0, 0] as const;
  const fall = (1 - k) * (1 - k);
  return [(rnd(`sx-${frame}`) - 0.5) * 2 * amp * fall, (rnd(`sy-${frame}`) - 0.5) * 2 * amp * fall] as const;
};

/** Pure deterministic hash in [0,1). Stateless, so any frame renders alone. */
export const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};
