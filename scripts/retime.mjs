#!/usr/bin/env node
// node scripts/retime.mjs src/data/tapwater.json public/captions.json
// Aligns each sentence's first word to the Whisper word list and writes real sentenceTimes + words.
import { readFileSync, writeFileSync } from "node:fs";

const [dataPath, capPath] = process.argv.slice(2);
if (!dataPath || !capPath) { console.error("usage: retime.mjs <data.json> <captions.json>"); process.exit(2); }
const data = JSON.parse(readFileSync(dataPath, "utf8"));
const words = JSON.parse(readFileSync(capPath, "utf8"));
if (!words.length) { console.error("captions.json has no words"); process.exit(1); }

const norm = (w) => w.toLowerCase().replace(/[^a-z0-9]/g, "");
let ptr = 0, misses = 0;
const starts = data.sentences.map((s) => {
  const toks = s.split(/\s+/).map(norm).filter(Boolean);
  let hit = -1;
  for (let j = ptr; j < Math.min(words.length, ptr + 8); j++) if (norm(words[j].text) === toks[0]) { hit = j; break; }
  if (hit < 0) { misses++; hit = Math.min(ptr, words.length - 1); }
  ptr = hit + toks.length;
  return words[hit].start;
});
for (let i = 1; i < starts.length; i++) if (starts[i] <= starts[i - 1]) starts[i] = starts[i - 1] + 0.3;   // keep strictly increasing
data.sentenceTimes = starts.map((s) => +Math.max(0, s - 0.05).toFixed(3));                                 // land marks just before the word
data.words = words;
const lastEnd = words[words.length - 1].end;
data.meta.durationSec = Math.max(data.meta.durationSec, Math.ceil(lastEnd + 1.0));
writeFileSync(dataPath, JSON.stringify(data, null, 2));
console.log(`retimed ${starts.length} sentences from ${words.length} words (${misses} unmatched), duration ${data.meta.durationSec}s`);
