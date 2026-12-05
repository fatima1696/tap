// Turns the plan (sentence numbers) into times. Pure: no Remotion / React.
import type { ScriptData, PlanScene, Overlay } from "./types";

export type RScene = PlanScene & { from: number; to: number; marks: number[]; len: number };
export type ROverlay = Overlay & { from: number; to: number };

export function resolve(d: ScriptData): { scenes: RScene[]; overlays: ROverlay[]; total: number } {
  const T = d.sentenceTimes;
  const total = d.meta.durationSec;
  const scenes: RScene[] = d.scenes.map((s, n) => {
    const from = n === 0 ? 0 : T[s.sentences[0]];
    const next = d.scenes[n + 1];
    const to = next ? T[next.sentences[0]] : total;
    const marks: number[] = [];
    for (let k = s.sentences[0]; k <= s.sentences[1]; k++) marks.push(T[k] - from);
    return { ...s, from, to, marks, len: to - from };
  });
  const overlays: ROverlay[] = d.overlays.map((o) => {
    const from = Math.min(T[o.sentence] + (o.offset ?? 0), total - 0.1);
    const endS = o.sentenceEnd ?? o.sentence;
    const nextStart = T[endS + 1] ?? total;
    const hold = o.type === "number" ? 2.2 : 2.6;
    const to = o.type === "title" ? nextStart : Math.min(from + hold, total);
    return { ...o, from, to };
  });
  return { scenes, overlays, total };
}
