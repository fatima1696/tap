#!/usr/bin/env python3
"""Synthesise the sound effects used by lib/events.ts: 3 variants of each cue, stdlib only, deterministic.

    python scripts/make_sfx_variants.py public/sfx

Names: thud whoosh pop tick chime riser hit sparkle swish revwhoosh  ->  sfx/<name>_<0|1|2>.wav
"""
import math, os, random, struct, sys, wave

SR = 44100


def write(path, samples, peak=0.85):
    m = max(1e-9, max(abs(s) for s in samples))
    g = peak / m
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(b"".join(struct.pack("<h", int(max(-1, min(1, s * g)) * 32767)) for s in samples))


def env(n, a, d):
    """attack/decay envelope, a and d in seconds"""
    out = []
    na = max(1, int(a * SR))
    for i in range(n):
        x = i / SR
        out.append(min(1.0, i / na) * math.exp(-x / d))
    return out


def lowpass(x, k):
    y, s = [], 0.0
    for v in x:
        s += k * (v - s); y.append(s)
    return y


def thud(v, r):
    f0 = 95 - 12 * v
    n = int(0.28 * SR); e = env(n, 0.002, 0.07)
    return [math.sin(2 * math.pi * (f0 + 70 * math.exp(-i / SR / 0.03)) * i / SR) * e[i] + 0.15 * (r.random() * 2 - 1) * e[i] * math.exp(-i / SR / 0.01) for i in range(n)]


def whoosh(v, r, reverse=False):
    n = int((0.55 + 0.1 * v) * SR)
    noise = [r.random() * 2 - 1 for _ in range(n)]
    out = []
    for i in range(n):
        u = i / n
        k = 0.02 + 0.5 * math.sin(math.pi * u) ** 2                    # sweeping low-pass opens and closes
        out.append(noise[i] * k)
    y = lowpass(out, 0.5)
    y = [y[i] * math.sin(math.pi * i / n) ** 1.5 for i in range(n)]
    return y[::-1] if reverse else y


def pop(v, r):
    n = int(0.12 * SR); e = env(n, 0.001, 0.03)
    f = 520 + 90 * v
    return [math.sin(2 * math.pi * (f + 900 * math.exp(-i / SR / 0.012)) * i / SR) * e[i] for i in range(n)]


def tick(v, r):
    n = int(0.05 * SR); e = env(n, 0.0005, 0.008)
    f = 1800 + 150 * v
    return [(math.sin(2 * math.pi * f * i / SR) + 0.4 * (r.random() * 2 - 1)) * e[i] for i in range(n)]


def chime(v, r):
    n = int(0.9 * SR); e = env(n, 0.003, 0.28)
    base = [880, 988, 1047][v]
    return [sum(math.sin(2 * math.pi * base * m * i / SR) / m for m in (1, 2, 3)) * e[i] for i in range(n)]


def riser(v, r):
    n = int(0.8 * SR)
    ph, out = 0.0, []
    for i in range(n):
        u = i / n
        ph += 2 * math.pi * (180 + (900 + 120 * v) * u * u) / SR
        out.append((math.sin(ph) * 0.6 + (r.random() * 2 - 1) * 0.4 * u) * (u ** 1.5))
    return out


def hit(v, r):
    n = int(0.6 * SR); e = env(n, 0.002, 0.16)
    f0 = 60 + 6 * v
    return [(math.sin(2 * math.pi * f0 * i / SR) + 0.5 * (r.random() * 2 - 1) * math.exp(-i / SR / 0.02)) * e[i] for i in range(n)]


def sparkle(v, r):
    n = int(0.5 * SR); out = [0.0] * n
    for _ in range(9):
        t0 = int(r.random() * 0.3 * SR); f = 2400 + r.random() * 3000 + 200 * v
        for i in range(int(0.08 * SR)):
            if t0 + i < n:
                out[t0 + i] += math.sin(2 * math.pi * f * i / SR) * math.exp(-i / SR / 0.02) * 0.4
    return out


def swish(v, r):
    n = int(0.25 * SR)
    y = lowpass([(r.random() * 2 - 1) for _ in range(n)], 0.25 + 0.1 * v)
    return [y[i] * math.sin(math.pi * i / n) for i in range(n)]


KINDS = {
    "thud": thud, "whoosh": whoosh, "pop": pop, "tick": tick, "chime": chime, "riser": riser, "hit": hit,
    "sparkle": sparkle, "swish": swish, "revwhoosh": lambda v, r: whoosh(v, r, reverse=True),
}

if __name__ == "__main__":
    out = sys.argv[1] if len(sys.argv) > 1 else "public/sfx"
    os.makedirs(out, exist_ok=True)
    for name, fn in KINDS.items():
        for v in range(3):
            r = random.Random(f"{name}-{v}")                       # deterministic: same files every run
            write(os.path.join(out, f"{name}_{v}.wav"), fn(v, r))
    print(f"wrote {len(KINDS) * 3} files to {out}")
