#!/usr/bin/env python3
"""Soft looping pad (Am - F - C - G, 6 s each) -> mp3.   python scripts/make_music.py public/music/bed.mp3"""
import math, os, struct, subprocess, sys, tempfile, wave

SR = 22050
CH = [[220.00, 261.63, 329.63], [174.61, 220.00, 261.63], [261.63, 329.63, 392.00], [196.00, 246.94, 293.66]]
SEG = 6.0
out = sys.argv[1] if len(sys.argv) > 1 else "public/music/bed.mp3"
os.makedirs(os.path.dirname(out) or ".", exist_ok=True)
n_seg = int(SEG * SR)
samples = []
for chord in CH:
    for i in range(n_seg):
        t = i / SR
        env = min(1.0, t / 1.2) * min(1.0, (SEG - t) / 1.2)                    # crossfade-ish swell per chord
        s = 0.0
        for f in chord:
            s += math.sin(2 * math.pi * f * t) + 0.5 * math.sin(2 * math.pi * (f * 1.004) * t)
        s += 0.8 * math.sin(2 * math.pi * (chord[0] / 2) * t)                   # bass
        s *= 0.5 + 0.12 * math.sin(2 * math.pi * 0.25 * t)                      # slow tremolo
        samples.append(s * env)
m = max(abs(x) for x in samples)
with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
    path = tmp.name
with wave.open(path, "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes(b"".join(struct.pack("<h", int(x / m * 0.6 * 32767)) for x in samples))
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", path, "-b:a", "96k", out], check=True)
os.unlink(path)
print("wrote", out)
