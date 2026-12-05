// Caption chunking. Pure.
import type { Word } from "./types";
export type Chunk = { words: Word[]; start: number; end: number };

const BREAK = /[.,!?;:]$/;
export function chunkWords(words: Word[], maxWords = 3, maxDur = 1.5): Chunk[] {
  const out: Chunk[] = [];
  let cur: Word[] = [];
  const flush = () => { if (cur.length) { out.push({ words: cur, start: cur[0].start, end: cur[cur.length - 1].end }); cur = []; } };
  for (const w of words) {
    cur.push(w);
    if (cur.length >= maxWords || BREAK.test(w.text) || w.end - cur[0].start > maxDur) flush();
  }
  flush();
  // close tiny gaps so captions do not flicker between chunks
  for (let i = 0; i < out.length - 1; i++) if (out[i + 1].start - out[i].end < 0.25) out[i].end = out[i + 1].start;
  return out;
}

/** Spread each sentence's words evenly over its time span (used when there is no Whisper output). */
export function fallbackWords(sentences: string[], starts: number[], total: number): Word[] {
  const out: Word[] = [];
  sentences.forEach((s, i) => {
    const ws = s.split(/\s+/).filter(Boolean);
    const a = starts[i], b = (starts[i + 1] ?? total - 0.5) - 0.1;
    ws.forEach((w, k) => out.push({ text: w, start: a + ((b - a) * k) / ws.length, end: a + ((b - a) * (k + 1)) / ws.length }));
  });
  return out;
}
