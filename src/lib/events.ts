// Motion events -> sound cues. Pure: no Remotion / Three / React.
export type EvKind = "arrive" | "whip" | "pop" | "count" | "land" | "reveal" | "burst" | "swap" | "loop";
export type Ev = { t: number; kind: EvKind; gain?: number; i?: number; dur?: number };
export type Cue = { at: number; file: string; vol: number; rate?: number; kind: string };

const db = (d: number) => Math.pow(10, d / 20);
export const TICK_GAP = 0.13;       // spacing of ticks inside a `count` event
export const MERGE_GAP = 0.12;      // same-kind cues closer than this are merged
export const VARIANTS = 3;

type Spec = { file: string; db: number; lead?: number };
const SPEC: Record<Exclude<EvKind, "count" | "reveal">, Spec> = {
  arrive: { file: "thud", db: -14 },
  whip:   { file: "whoosh", db: -12, lead: 0.12 },
  pop:    { file: "pop", db: -18 },
  land:   { file: "chime", db: -12 },
  burst:  { file: "sparkle", db: -14 },
  swap:   { file: "swish", db: -16 },
  loop:   { file: "revwhoosh", db: -12, lead: 0.9 },
};

export function eventsToCues(evs: Ev[], variants = VARIANTS): Cue[] {
  const counters: Record<string, number> = {};
  const next = (name: string) => (counters[name] = (counters[name] ?? -1) + 1) % variants;
  const out: Cue[] = [];
  const push = (name: string, at: number, dbv: number, gain = 1, rate?: number) => {
    const v = next(name);
    out.push({ at: Math.max(0, at), file: `sfx/${name}_${v}.wav`, vol: db(dbv) * gain, rate, kind: name });
  };
  const sorted = [...evs].sort((a, b) => a.t - b.t);
  for (const e of sorted) {
    const g = e.gain ?? 1;
    const semis = e.i !== undefined ? Math.pow(2, e.i / 12) : undefined;
    if (e.kind === "count") {
      const n = Math.max(1, Math.round((e.dur ?? 1) / TICK_GAP));
      for (let k = 0; k < n; k++) push("tick", e.t + k * TICK_GAP, -22, g, Math.pow(2, k / 24));
    } else if (e.kind === "reveal") {
      push("riser", e.t - 0.8, -14, g);
      push("hit", e.t, -10, g);
    } else {
      const s = SPEC[e.kind];
      push(s.file, e.t - (s.lead ?? 0), s.db, g, e.kind === "pop" ? semis : undefined);
    }
  }
  // merge same-kind cues that are too close (keep the louder one)
  out.sort((a, b) => a.at - b.at);
  const merged: Cue[] = [];
  for (const c of out) {
    const prev = [...merged].reverse().find((m) => m.kind === c.kind);
    if (prev && c.at - prev.at < MERGE_GAP) { if (c.vol > prev.vol) { prev.vol = c.vol; prev.file = c.file; } continue; }
    merged.push(c);
  }
  // different kinds landing together: the quieter one is delayed 0.05 s so they do not smear
  for (let i = 0; i < merged.length; i++) for (let j = i + 1; j < merged.length; j++) {
    if (Math.abs(merged[j].at - merged[i].at) < 0.05 && merged[j].kind !== merged[i].kind) {
      const q = merged[j].vol < merged[i].vol ? merged[j] : merged[i];
      if (q.kind === "tick") q.vol = 0;      // a tick under another cue is dropped, not shifted (keeps tick spacing even)
      else q.at += 0.05;
    }
  }
  return merged.filter((c) => c.vol > 0).sort((a, b) => a.at - b.at);
}

/** Density audit over cue times. longestGap covers the whole scene [0, len]. */
export function density(evs: Ev[], len: number) {
  const times = eventsToCues(evs).map((c) => c.at).filter((t) => t >= 0 && t <= len);
  const pts = [0, ...times, len].sort((a, b) => a - b);
  let longestGap = 0;
  for (let i = 1; i < pts.length; i++) longestGap = Math.max(longestGap, pts[i] - pts[i - 1]);
  return { longestGap, perSecond: times.length / Math.max(len, 1e-6), cues: times.length };
}
