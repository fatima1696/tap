#!/usr/bin/env node
// node scripts/build-script-json.mjs script.txt src/data/tapwater.plan.json src/data/tapwater.json 35
// One sentence per line in script.txt. Makes a first-guess sentenceTimes (words / 3.05 per second,
// scaled to fit the given length); scripts/retime.mjs replaces it with the real Whisper times.
import { readFileSync, writeFileSync, existsSync } from "node:fs";

const [txtPath, planPath, outPath, secsArg] = process.argv.slice(2);
if (!txtPath || !planPath || !outPath || !secsArg) {
  console.error("usage: build-script-json.mjs <script.txt> <plan.json> <out.json> <seconds>");
  process.exit(2);
}
const secs = Number(secsArg);
const sentences = readFileSync(txtPath, "utf8").split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
const plan = JSON.parse(readFileSync(planPath, "utf8"));

const WPS = 3.05, GAP = 0.35, START = 0.2, TAIL = 0.6;
let t = START;
const est = sentences.map((s) => { const a = t; t += s.split(/\s+/).length / WPS + GAP; return a; });
const factor = (secs - TAIL - START) / (t - START);
const sentenceTimes = est.map((a) => +(START + (a - START) * factor).toFixed(3));

const need = Math.max(...plan.scenes.flatMap((s) => s.sentences), ...plan.overlays.map((o) => o.sentenceEnd ?? o.sentence));
if (need >= sentences.length) { console.error(`plan refers to sentence ${need} but the script has only ${sentences.length}`); process.exit(1); }

const meta = { ...plan.meta, durationSec: secs };
if (existsSync("public/voice.mp3")) meta.voiceFile = "voice.mp3";
if (existsSync("public/music/bed.mp3")) meta.bedFile = "music/bed.mp3";
writeFileSync(outPath, JSON.stringify({ ...plan, meta, sentences, sentenceTimes }, null, 2));
console.log(`${sentences.length} sentences, ${secs}s, voice=${meta.voiceFile ?? "none"}, bed=${meta.bedFile ?? "none"} -> ${outPath}`);
