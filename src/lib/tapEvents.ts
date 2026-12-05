// Beat times (scene-local seconds) for every scene. Scenes animate from BEATS, and EVENTS are built from the
// same numbers, so picture and sound cannot drift apart. Pure: no Remotion / Three / React.
import type { Ev } from "./events";
import { TM, TB, doorPasses } from "./tap";

export type Beats = Record<string, number>;
const m = (marks: number[], i: number, fb: number) => (marks && marks[i] !== undefined ? marks[i] : fb);

export function beats(id: string, marks: number[], L: number): Beats {
  const a = m(marks, 0, 0), b = m(marks, 1, a + 3.9), c = m(marks, 2, b + 4);
  switch (id) {
    case "hook": return {
      tapIn: a - 0.15, flowOn: a + 0.1, flowDur: 0.9, count: a + 0.3, countDur: 1.0, gaugeTop: a + 1.4, gaugeBot: a + 2.0, swish: a + 2.5, out: L - 0.35,
    };
    case "tap": return {
      zoom: a, gaugeA: a + 0.8, thick: a + 1.6, sw0: a + 2.4, sw1: a + 3.2, sw2: a + 3.8, pan: b, panMid: b + 0.35, gaugeB: b + 0.7, narrow: b + 1.4, out: L - 0.35,
    };
    case "gravity": return {
      arrow0: a + 0.1, arrowGap: 0.2, pull: a + 1.2, release: b + 0.2, land: b + 3.0, out: L - 0.35, whip: b,
    };
    case "flux": return { cut: a, slab0: a + 0.2, pill: a + 1.2, gates: a + 1.5, equal: a + 3.0, out: L - 0.35 };
    case "door": return { cut: a, wall: a + 0.1, fastOn: b, swapWater: c, same: c + 0.6, out: L - 0.35 };
    case "speed": return {
      cut: a, num2: a + 0.3, discB: a + 1.0, numHalf: a + 1.6, half: a + 2.0, sw0: a + 2.6, sw1: a + 3.0, morph: b + 0.1, morphDur: 1.1, settle: b + 1.3, whip: b, out: L - 0.35,
    };
    case "drops": return { cut: a, whip: a + 0.1, ripple0: a + 0.3, rippleDur: 1.2, count: a + 0.4, countDur: 0.9, pill: a + 0.6, t0: a + 1.5, land: a + 2.2, loop: L - 0.05 };
  }
  return {};
}

export function events(id: string, marks: number[], L: number): Ev[] {
  const B = beats(id, marks, L);
  const ev: Ev[] = [];
  const e = (t: number, kind: Ev["kind"], extra: Partial<Ev> = {}) => ev.push({ t, kind, ...extra });
  switch (id) {
    case "hook":
      e(B.tapIn, "arrive"); e(B.flowOn, "whip"); e(B.count, "count", { dur: B.countDur });
      e(B.gaugeTop, "pop", { i: 2 }); e(B.gaugeBot, "pop", { i: 5 }); e(B.swish, "swap", { gain: 0.6 }); e(B.out, "swap");
      break;
    case "tap":
      e(B.zoom, "whip"); e(B.gaugeA, "pop", { i: 2 }); e(B.thick, "land");
      e(B.sw0, "swap", { gain: 0.6 }); e(B.sw1, "swap", { gain: 0.6 }); e(B.sw2, "swap", { gain: 0.6 });
      e(B.pan, "whip"); e(B.panMid, "swap", { gain: 0.6 }); e(B.gaugeB, "pop", { i: 5 }); e(B.narrow, "land"); e(B.out, "swap");
      break;
    case "gravity":
      for (let i = 0; i < 3; i++) e(B.arrow0 + B.arrowGap * i, "pop", { i: i * 2 });
      e(B.pull, "arrive"); e(B.whip, "whip");
      for (let t = B.release; t < B.land - 0.2; t += TM) e(t, "pop", { gain: 0.5, i: Math.round(t * 3) % 6 });
      e(B.land, "land"); e(B.out, "swap");
      break;
    case "flux":
      e(B.cut, "swap");
      for (let t = B.slab0; t < B.equal + 0.4; t += TM) e(t, "pop", { gain: 0.5, i: Math.round(t * 3) % 6 });
      e(B.pill, "pop", { i: 7 }); e(B.gates, "burst", { gain: 0.7 }); e(B.equal, "land"); e(B.out, "swap");
      break;
    case "door": {
      e(B.cut, "swap"); e(B.wall, "arrive");
      for (const t of doorPasses("slow", L - 0.4)) e(t, "pop", { gain: 0.55, i: 3 });
      for (const t of doorPasses("fast", L - 0.4)) e(t, "pop", { gain: 0.55, i: 8 });
      e(B.fastOn, "whip"); e(B.swapWater, "swap"); e(B.same, "burst", { gain: 0.7 }); e(B.out, "swap");
      break;
    }
    case "speed":
      e(B.cut, "swap"); e(B.num2, "pop", { i: 7 }); e(B.discB, "pop", { i: 3 }); e(B.numHalf, "pop", { i: 9 }); e(B.half, "land");
      e(B.sw0, "swap", { gain: 0.6 }); e(B.sw1, "swap", { gain: 0.6 });
      e(B.whip, "whip"); e(B.morph, "count", { dur: B.morphDur }); e(B.settle, "land"); e(B.out, "swap");
      break;
    case "drops":
      e(B.cut, "swap"); e(B.whip, "whip"); e(B.count, "count", { dur: B.countDur }); e(B.pill, "pop", { i: 7 });
      for (let n = 0; n < 5; n++) e(B.t0 + n * 2 * TB, "burst", { gain: 0.5 });
      e(B.t0 + 5 * 2 * TB, "pop", { gain: 0.5, i: 2 });
      e(B.land, "land"); e(B.loop, "loop");
      break;
  }
  return ev;
}
