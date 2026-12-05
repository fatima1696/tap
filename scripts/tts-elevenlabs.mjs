#!/usr/bin/env node
// node scripts/tts-elevenlabs.mjs script.txt public/voice_raw.mp3   (env: ELEVENLABS_API_KEY, ELEVENLABS_VOICE_ID)
import { readFileSync, writeFileSync } from "node:fs";
const [txt, out] = process.argv.slice(2);
const key = process.env.ELEVENLABS_API_KEY, voice = process.env.ELEVENLABS_VOICE_ID;
if (!key || !voice) { console.error("set ELEVENLABS_API_KEY and ELEVENLABS_VOICE_ID"); process.exit(1); }
const text = readFileSync(txt, "utf8").split(/\r?\n/).map((s) => s.trim()).filter(Boolean).join(" ");
const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice}?output_format=mp3_44100_128`, {
  method: "POST", headers: { "xi-api-key": key, "content-type": "application/json" },
  body: JSON.stringify({ text, model_id: "eleven_multilingual_v2" }),
});
if (!res.ok) { console.error("ElevenLabs error", res.status, await res.text()); process.exit(1); }
writeFileSync(out, Buffer.from(await res.arrayBuffer()));
console.log("wrote", out);
