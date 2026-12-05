// npx tsx scripts/selftest-project.ts : camera path, time resolution, caption chunking, plan vs registry.
import { readFileSync } from "node:fs";
import { samplePath3D, CamKey3D } from "../src/lib/camera";
import { resolve } from "../src/lib/resolve";
import { chunkWords, fallbackWords } from "../src/lib/captions";
import type { ScriptData } from "../src/lib/types";

let fails = 0;
const ok = (c: boolean, m: string) => { if (!c) { fails++; console.error("FAIL", m); } else console.log("ok  ", m); };
const near = (a: number, b: number, e = 1e-9) => Math.abs(a - b) <= e;

const keys: CamKey3D[] = [
  { t: 0, pos: [0, 0, 10], look: [0, 0, 0], fov: 30 }, { t: 2, pos: [4, 2, 6], look: [1, 0, 0], fov: 40 }, { t: 5, pos: [0, 5, 0], look: [0, 0, -5], fov: 50 },
];
for (const k of keys) { const s = samplePath3D(keys, k.t); ok(near(s.pos[0], k.pos[0]) && near(s.fov, k.fov), `camera hits key at t=${k.t}`); }
ok(samplePath3D(keys, -3).fov === 30 && samplePath3D(keys, 99).fov === 50, "camera holds first/last key outside the range");
{ let prev = -1, mono = true; for (let t = 0; t <= 2; t += 0.02) { const x = samplePath3D(keys, t).pos[0]; if (x < prev - 1e-9) mono = false; prev = x; } ok(mono, "camera moves monotonically between keys"); }
{ const f = samplePath3D([{ ...keys[0], t: 1 }, { ...keys[1], t: 1 }], 1).fov; ok(Number.isFinite(f) && (f === 30 || f === 40), "equal key times give a finite camera (no divide by zero)"); }

const data = JSON.parse(readFileSync(new URL("../src/data/script.json", import.meta.url), "utf8")) as ScriptData;
const R = resolve(data);
ok(R.scenes.length === data.scenes.length, "every plan scene resolves");
ok(R.scenes.every((s, i) => i === 0 ? s.from === 0 : near(s.from, R.scenes[i - 1].to)), "scenes tile the timeline with no gap or overlap");
ok(near(R.scenes[R.scenes.length - 1].to, data.meta.durationSec), "last scene ends at the video end");
ok(R.scenes.every((s) => s.marks[0] >= 0 && s.marks.every((m, i, a) => i === 0 || m > a[i - 1])), "marks are non-negative and increasing");
ok(R.overlays.every((o) => o.from >= 0 && o.to > o.from && o.to <= data.meta.durationSec + 1e-9), "overlays fit inside the video");
ok(data.sentenceTimes.every((t, i, a) => i === 0 || t > a[i - 1]), "sentence times strictly increase");

const fw = fallbackWords(data.sentences, data.sentenceTimes, data.meta.durationSec);
const ch = chunkWords(fw);
ok(ch.every((c) => c.words.length <= 3), "caption chunks hold at most 3 words");
ok(ch.every((c, i) => i === 0 || c.start >= ch[i - 1].start), "caption chunks are in order");
ok(ch.flatMap((c) => c.words).length === fw.length, "no caption word is lost");

const reg = readFileSync(new URL("../src/scenes/registry.ts", import.meta.url), "utf8");
ok(data.scenes.every((s) => reg.includes(s.component)), "every plan component is in registry.ts");
console.log(fails ? `\n${fails} FAILED` : "\nall checks passed");
process.exit(fails ? 1 : 0);
