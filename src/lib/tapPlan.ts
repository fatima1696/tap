// Script, scene map and a first-guess timing (words / 3.05 per second), shared by tests and cue generation.
export const SENTENCES = [
  "A stream of water gets thinner as it falls.",
  "Look at a tap, and the stream is thick near the spout.",
  "Lower down, it is much narrower.",
  "Gravity pulls the water downward.",
  "Each part of the stream speeds up as it falls.",
  "The same amount of water must pass every point each second.",
  "Think of people walking through a doorway.",
  "If they walk faster, they can stand further apart, and the same number still pass.",
  "Water works the same way.",
  "Twice the speed means half the stream's cross-section.",
  "So the stream narrows.",
  "Lower still, surface tension pulls it into round drops.",
];
export const SCENES: { id: string; sentences: [number, number] }[] = [
  { id: "hook", sentences: [0, 0] },
  { id: "tap", sentences: [1, 2] },
  { id: "gravity", sentences: [3, 4] },
  { id: "flux", sentences: [5, 5] },
  { id: "door", sentences: [6, 8] },
  { id: "speed", sentences: [9, 10] },
  { id: "drops", sentences: [11, 11] },
];
export const WPS = 3.05, GAP = 0.35, START = 0.2, TAIL = 0.6;

export function estimateTimes(sentences = SENTENCES): { starts: number[]; total: number } {
  const starts: number[] = [];
  let t = START;
  for (const s of sentences) { starts.push(t); t += s.split(/\s+/).length / WPS + GAP; }
  return { starts, total: t + TAIL };
}

export type Span = { id: string; from: number; to: number; marks: number[]; len: number };
export function sceneSpans(starts: number[], total: number): Span[] {
  return SCENES.map((s, n) => {
    const from = n === 0 ? 0 : starts[s.sentences[0]];
    const next = SCENES[n + 1];
    const to = next ? starts[next.sentences[0]] : total;
    const marks: number[] = [];
    for (let k = s.sentences[0]; k <= s.sentences[1]; k++) marks.push(starts[k] - from);
    return { id: s.id, from, to, marks, len: to - from };
  });
}
