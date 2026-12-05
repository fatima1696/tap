// Run: npx tsx scripts/selftest-tap.ts   (no browser, no network)
import { readFileSync } from "node:fs";
import { eventsToCues, density, MERGE_GAP } from "../src/lib/events";
import { overshoot, stagger, pulse } from "../src/lib/motion";
import {
  W, FALL, speed, radius, area, flux, heightForSpeed, tof, hAge, Rb, Vb, LAMBDA, TB, DROP_R, DROP_SLOTS, DROP_LIFE, eps, jetRadius, bandIndex,
  dropAt, TM, SLAB_SLOTS, slab, parcelH, gateFlash, DOOR, spacing, personCount, personZ, doorPasses,
} from "../src/lib/tap";
import { SENTENCES, SCENES, estimateTimes, sceneSpans } from "../src/lib/tapPlan";
import { events, beats } from "../src/lib/tapEvents";

let fails = 0;
const ok = (c: boolean, msg: string) => { if (!c) { fails++; console.error("FAIL", msg); } else console.log("ok  ", msg); };
const near = (a: number, b: number, eps = 1e-9) => Math.abs(a - b) <= eps;

// ---- sentences 1-5: thinner, thick near the spout, narrow lower down, speeds up
{
  let mono = true, fast = true;
  for (let h = 0; h < FALL; h += 0.01) { if (radius(h + 0.01) >= radius(h)) mono = false; if (speed(h + 0.01) <= speed(h)) fast = false; }
  ok(mono, "the stream gets thinner the further it falls (script: thinner as it falls)");
  ok(fast, "every part of the stream speeds up as it falls (script: speeds up)");
  ok(radius(0) === W.r0, "at the spout the stream has the spout radius");
  ok(radius(0.45) / radius(3.4) > 1.5, "thick near the spout is clearly wider than lower down (gauge heights 0.45 and 3.4)");
  ok(radius(FALL) < 0.5 * W.r0, `at the bottom the stream is under half the spout radius (${(radius(FALL) / W.r0).toFixed(2)})`);
  ok(near(speed(0), W.v0) && near(speed(1) ** 2, W.v0 ** 2 + 2 * W.g), "speed follows v^2 = v0^2 + 2 g h");
  for (const h of [0.3, 1.7, 4.4]) ok(near(hAge(tof(h)), h, 1e-9), `a parcel falling for tof(${h}) has fallen ${h}`);
}
// ---- sentence 6: the same amount of water passes every point each second
{
  let worst = 0;
  for (let h = 0; h <= FALL; h += 0.05) worst = Math.max(worst, Math.abs(flux(h) - flux(0)) / flux(0));
  ok(worst < 1e-12, `area x speed is the same at every height (max relative error ${worst.toExponential(1)})`);
}
// ---- sentence 10: twice the speed means half the cross-section
{
  const h2 = heightForSpeed(2);
  ok(near(speed(h2), 2 * W.v0, 1e-9), `speed doubles at h = ${h2.toFixed(3)}`);
  ok(near(area(h2) / area(0), 0.5, 1e-9), "twice the speed -> exactly half the cross-section area (script sentence 10)");
  ok(near(radius(h2) / radius(0), Math.SQRT1_2, 1e-9), "so the radius is 1/sqrt(2) of the spout radius (the half-area disc in the picture)");
  const h3 = heightForSpeed(3); ok(near(area(h3) / area(0), 1 / 3, 1e-9), "three times the speed -> a third of the area");
}
// ---- sentence 12: surface tension pulls the stream into round drops (Plateau-Rayleigh)
ok(near(LAMBDA / Rb, 9.01, 1e-9), "ripple wavelength is 9.01 jet radii (Rayleigh's most unstable wavelength)");
ok(near((4 / 3) * Math.PI * DROP_R ** 3, Math.PI * Rb * Rb * LAMBDA, 1e-9), "one drop holds exactly one wavelength of water (volume conserved)");
ok(Math.abs(DROP_R / Rb - 1.89) < 0.01, `drops are about 1.89x the jet radius (${(DROP_R / Rb).toFixed(3)})`);
ok(near(Vb * TB, LAMBDA, 1e-9), "drops leave one wavelength apart");
{
  const t0 = 3, tb = (j: number) => t0 + j * TB;
  const birthY = dropAt(0, tb(0) + 0.08, t0);
  ok(near(birthY[1], W.topY - W.hb - Vb * 0.08 - 0.5 * W.g * 0.0064, 1e-9) && near(birthY[3], DROP_R, 1e-9), "a drop appears at the breakup height at full drop size");
  const ys = Array.from({ length: DROP_SLOTS }, (_, j) => dropAt(j, 3 + 20 * TB * DROP_SLOTS + 0.0123, t0)).filter((p) => p[3] > 0).map((p) => p[1]).sort((a, b) => b - a);
  const gaps = ys.slice(1).map((y, i) => ys[i] - y);
  ok(gaps.length >= 1 && gaps.every((g, i) => i === 0 || g > gaps[i - 1]), "falling drops spread further apart as they speed up");
  ok(ys.every((y) => y <= W.topY - W.hb + 1e-9 && y >= W.groundY - 1e-6), "drops stay between the breakup point and the basin");
  ok(DROP_LIFE > 0.1 && DROP_SLOTS >= 2, `drop slots cover a full fall (${DROP_SLOTS} slots, ${DROP_LIFE.toFixed(2)} s)`);
}
{
  let minR = Infinity, maxRel = 0, calm = true;
  for (let h = 0; h <= W.hb; h += 0.02) for (let t = 0; t < 2; t += 0.05) {
    const r = jetRadius(h, t, 1, 1), rel = r / radius(h); minR = Math.min(minR, rel); maxRel = Math.max(maxRel, Math.abs(rel - 1));
    if (h < W.hm && Math.abs(rel - 1) > 1e-12) calm = false;
  }
  ok(minR > 0.4 && maxRel <= W.eps + 1e-9, `ripples never pinch the jet shut before breakup (min ${minR.toFixed(2)} of base radius)`);
  ok(calm, "the upper stream is smooth: ripples only grow below the ripple start height");
  ok(near(jetRadius(2, 1, 0, 1), radius(2)) && near(jetRadius(2, 1, 0, 0), W.r0), "ripple 0 gives the true profile; morph 0 gives a uniform tube");
  ok(eps(W.hb) === W.eps && eps(W.hm) === 0, "ripple strength grows from 0 to its maximum at breakup");
}
{
  const first = (h: number) => bandIndex(h, 0), edge = (k: number) => { for (let h = 0; h < FALL; h += 0.0005) if (first(h) < k && first(h + 0.0005) >= k) return h; return NaN; };
  const top = edge(2) - edge(1), bottom = edge(4) - edge(3);
  ok(Number.isFinite(top) && Number.isFinite(bottom) && bottom > top * 1.5, "colour bands stretch as the water speeds up (bands carried by the flow)");
}

// ---- equal-volume slabs (continuity): the same amount of water in every slab
{
  let worst = 0, checked = 0;
  for (let j = 0; j < SLAB_SLOTS; j++) for (let t = 2; t < 6; t += 0.137) {
    const s = slab(j, t); if (!s) continue;
    const [hi, lo] = s; if (hi <= 1e-9 || lo >= FALL - 1e-9) continue;   // skip slabs still being born at the spout or cut off at the basin
    let vol = 0; const n = 2000; for (let k = 0; k < n; k++) vol += area(hi + ((k + 0.5) / n) * (lo - hi)) * ((lo - hi) / n);
    worst = Math.max(worst, Math.abs(vol - flux(0) * TM) / (flux(0) * TM)); checked++;
  }
  ok(checked > 10 && worst < 1e-6, `every slab holds exactly flow x ${TM}s of water (${checked} slabs, max error ${worst.toExponential(1)})`);
  const thick = slab(0, 0.5)!, thin = slab(0, 1.3);
  ok(!!thin && (thin[1] - thin[0]) > (thick[1] - thick[0]), "lower slabs are longer (faster) and thinner (same volume)");
}
{
  const count = (hg: number) => { let n = 0, prev = 0; for (let t = 0; t < 10; t += 0.002) { const f = gateFlash(t, hg); if (f > 0.9 && prev <= 0.9) n++; prev = f; } return n; };
  const c = [1.0, 2.4, 3.8].map(count);
  ok(c.every((x) => Math.abs(x - c[0]) <= 1) && c[0] >= 30, `all three gates flash at the same rate (${c.join(", ")} in 10 s)`);
  const p0 = parcelH(0, 1.0, 0), p1 = parcelH(1, 1.0, 0), p2 = parcelH(2, 1.0, 0);
  ok(p0 !== null && p1 !== null && p2 !== null && p0 > p1 && p1 > p2 && (p0 - p1) > (p1 - p2), "parcels released at equal times spread further apart as they fall");
}

// ---- sentences 7-9: people through a doorway
{
  ok(near(spacing(DOOR.fast) / spacing(DOOR.slow), 2, 1e-12), "fast walkers stand twice as far apart (script: they can stand further apart)");
  const T = 60, a = doorPasses("slow", T).length, b = doorPasses("fast", T).length;
  ok(Math.abs(a - b) <= 1 && a >= 39, `the same number of people pass the door each second in both lanes (${a} vs ${b} in ${T}s)`);
  ok(DOOR.LEN % spacing(DOOR.slow) === 0 && DOOR.LEN % spacing(DOOR.fast) === 0, "lane length is a whole number of spacings, so the loop has no seam");
  for (const lane of ["slow", "fast"] as const) {
    const v = DOOR[lane], zs = Array.from({ length: personCount(v) }, (_, i) => personZ(lane, i, 7.77)).sort((x, y) => x - y);
    const d = zs.slice(1).map((z, i) => z - zs[i]);
    ok(d.every((x) => near(x, spacing(v), 1e-9)), `${lane} lane: people are evenly spaced by ${spacing(v)}`);
    ok(spacing(v) > 0.6, `${lane} lane: people never overlap`);
  }
  const ts = doorPasses("slow", 20), gaps = ts.slice(1).map((t, i) => t - ts[i]);
  ok(gaps.every((g) => near(g, DOOR.T, 1e-9)), `slow lane: one person every ${DOOR.T}s`);
  const tf = doorPasses("fast", 20), gf = tf.slice(1).map((t, i) => t - tf[i]);
  ok(gf.every((g) => near(g, DOOR.T, 1e-9)), `fast lane: also one person every ${DOOR.T}s`);
}

// ---- motion helpers + determinism
{ let peak = 0; for (let t = 0; t <= 1; t += 0.005) peak = Math.max(peak, overshoot(t, 0, 1)); ok(peak > 1.05 && peak < 1.12, `overshoot peaks above 1 (${peak.toFixed(3)})`); }
{ const first = [0, 1, 2, 3].map((i) => { for (let t = 0; t < 3; t += 0.005) if (stagger(t, 0, i) > 0.5) return t; return Infinity; });
  ok(first.every((v, i, a) => i === 0 || v > a[i - 1]), "stagger: each item arrives after the previous one"); }
ok(pulse(0.4, 0.2, 0.4) > 0.99 && pulse(0, 0.2) === 0, "pulse peaks mid-window, zero outside");
ok(JSON.stringify(dropAt(1, 9.3, 3)) === JSON.stringify(dropAt(1, 9.3, 3)) && jetRadius(3, 1.1) === jetRadius(3, 1.1), "model is deterministic");

// ---- sound cues
{
  const cues = eventsToCues([{ t: 1, kind: "pop" }, { t: 1.05, kind: "pop" }, { t: 2, kind: "arrive" }, { t: 2, kind: "land" }]);
  ok(cues.filter((c) => c.kind === "pop").length === 1, "same-kind cues closer than 0.12 s are merged");
  for (const id of ["gravity", "flux", "door", "drops"]) for (const kind of ["pop", "tick", "sparkle"]) {
    const ts = eventsToCues(events(id, [0.2, 4, 8], 9)).filter((c) => c.kind === kind).map((c) => c.at);
    ok(ts.every((t, i) => i === 0 || t - ts[i - 1] >= MERGE_GAP - 1e-9), `${id}: no two ${kind} cues closer than ${MERGE_GAP} s`);
  }
}

// ---- script / plan consistency
{
  const covered = SCENES.flatMap((s) => { const r: number[] = []; for (let k = s.sentences[0]; k <= s.sentences[1]; k++) r.push(k); return r; });
  ok(covered.length === SENTENCES.length && covered.every((v, i) => v === i), "every sentence belongs to exactly one scene, in order");
  const file = readFileSync(new URL("../script.txt", import.meta.url), "utf8").split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
  ok(file.length === SENTENCES.length && file.every((s, i) => s === SENTENCES[i]), "script.txt matches tapPlan.ts sentence for sentence");
  const plan = JSON.parse(readFileSync(new URL("../src/data/tapwater.plan.json", import.meta.url), "utf8"));
  ok(plan.scenes.length === SCENES.length && plan.scenes.every((s: any, i: number) => s.id === SCENES[i].id && s.sentences[0] === SCENES[i].sentences[0] && s.sentences[1] === SCENES[i].sentences[1]), "plan.json scenes match tapPlan.ts");
  ok(plan.overlays.length <= 8, `at most 8 text overlays (${plan.overlays.length})`);
  const nums = plan.overlays.filter((o: any) => o.type === "number").map((o: any) => o.text);
  ok(nums.includes("2×") && nums.includes("½"), "the two shown numbers match the spoken 'twice' and 'half'");
}

// ---- density audit (guide section 14): longest gap <= 0.8 s, >= 0.7 cues per second, per scene
{
  const { starts, total } = estimateTimes();
  const spans = sceneSpans(starts, total);
  let all = 0;
  console.log("\nscene     len   cues  cues/s  longest gap");
  for (const s of spans) {
    const evs = events(s.id, s.marks, s.len);
    const d = density(evs, s.len);
    all += d.cues;
    console.log(`${s.id.padEnd(8)} ${s.len.toFixed(2)}  ${String(d.cues).padStart(4)}  ${d.perSecond.toFixed(2)}    ${d.longestGap.toFixed(2)}`);
    ok(d.longestGap <= 0.8 + 1e-6, `${s.id}: longest gap ${d.longestGap.toFixed(2)} s <= 0.8`);
    ok(d.perSecond >= 0.7, `${s.id}: ${d.perSecond.toFixed(2)} cues/s >= 0.7`);
    const late = Object.entries(beats(s.id, s.marks, s.len)).filter(([k, v]) => !/Dur$|Gap$/.test(k) && v > s.len + 1e-9);
    ok(late.length === 0, `${s.id}: all beats fall inside the scene${late.length ? " (late: " + late.map(([k, v]) => `${k}=${v.toFixed(2)}`).join(", ") + ")" : ""}`);
  }
  ok(all / total >= 0.5, `video averages >= 1 cue per 2 s (${(all / total).toFixed(2)}/s)`);
}

console.log(fails ? `\n${fails} FAILED` : "\nall checks passed");
process.exit(fails ? 1 : 0);
