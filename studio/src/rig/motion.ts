// Motion helpers for cut-out puppets: pose keys with spring blends, overlapping action,
// and procedural life (breathing, sway, blinks, talk beats). All functions are pure in time.
import type {PoseState} from './Puppet';

export type PoseLib = Record<string, Record<string, number>>; // pose -> bone -> degrees
export type Key = {t: number; pose: string; dur?: number};    // switch to pose at t, blend over dur
export type Speech = {s: number; e: number; words: {w: string; s: number; e: number}[]};

// damped spring step response, 0 -> 1 (slight overshoot = weight)
export function springStep(x: number, damping = 0.55, freq = 2.2): number {
  if (x <= 0) return 0;
  const w = 2 * Math.PI * freq;
  const z = damping;
  const wd = w * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w * x) * (Math.cos(wd * x) + (z / Math.sqrt(1 - z * z)) * Math.sin(wd * x));
}

const depthCache = new Map<object, Record<string, number>>();
export function boneDepths(parents: Record<string, string | null>): Record<string, number> {
  const hit = depthCache.get(parents);
  if (hit) return hit;
  const d: Record<string, number> = {};
  const get = (n: string): number => (d[n] ??= parents[n] ? get(parents[n]!) + 1 : 0);
  Object.keys(parents).forEach(get);
  depthCache.set(parents, d);
  return d;
}

// Angle of each bone at time t from the pose keys. Children start a little later than their
// parents (overlapping action), and each transition settles with a soft spring.
export function posedAngles(lib: PoseLib, keys: Key[], t: number, parents: Record<string, string | null>, lag = 0.045): Record<string, number> {
  const depth = boneDepths(parents);
  const out: Record<string, number> = {};
  for (const bone of Object.keys(parents)) {
    const tb = t - lag * depth[bone];
    let val = lib[keys[0].pose]?.[bone] ?? 0;
    for (let i = 1; i < keys.length; i++) {
      const k = keys[i];
      if (tb < k.t) break;
      const target = lib[k.pose]?.[bone] ?? 0;
      const x = (tb - k.t) / (k.dur ?? 0.45);
      val = val + (target - val) * springStep(x * 0.9);
    }
    out[bone] = val;
  }
  return out;
}

// smooth value noise in [-1, 1]
export function noise(t: number, seed = 1): number {
  const i = Math.floor(t), f = t - i;
  const h = (n: number) => { const x = Math.sin((n + seed * 101.3) * 127.1) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; };
  const u = f * f * (3 - 2 * f);
  return h(i) * (1 - u) + h(i + 1) * u;
}

// Blink amount 0 (open) .. 1 (closed) at time t: seeded natural intervals + forced blinks.
export function blink(t: number, seed: number, forced: number[] = []): number {
  const shape = (d: number) => (d < 0 || d > 0.17 ? 0 : d < 0.055 ? d / 0.055 : d < 0.085 ? 1 : 1 - (d - 0.085) / 0.085);
  let v = 0;
  for (const f of forced) v = Math.max(v, shape(t - f));
  // natural rhythm: one blink every 2.2-4.8 s, occasionally a double blink
  let tt = 0.6 + ((seed * 0.37) % 1.3);
  let k = 0;
  while (tt < t + 0.2) {
    v = Math.max(v, shape(t - tt));
    const r = (Math.sin((k + 1) * 12.9898 + seed * 78.233) * 43758.5453) % 1;
    const rr = Math.abs(r);
    if (rr > 0.82) v = Math.max(v, shape(t - tt - 0.24));
    tt += 2.2 + rr * 2.6;
    k++;
  }
  return v;
}

// 0..1 mouth openness per frame from word timings: one open per syllable, smoothed.
export function mouthValue(speech: Speech[], t: number): number {
  for (const sp of speech) {
    if (t < sp.s - 0.05 || t > sp.e + 0.05) continue;
    for (const w of sp.words) {
      if (t < w.s || t > w.e) continue;
      const syl = Math.max(1, (w.w.toLowerCase().replace(/[^a-z]/g, '').match(/[aeiouy]+/g) ?? ['x']).length);
      const ph = ((t - w.s) / Math.max(0.08, w.e - w.s)) * syl;
      const f = ph - Math.floor(ph);
      return Math.sin(Math.PI * Math.min(1, f / 0.85)) ** 0.7;
    }
  }
  return 0;
}

// 0..1 "talking energy" around each speech, eased in and out: drives head nods and gestures.
export function talkAmount(speech: Speech[], t: number): number {
  let v = 0;
  for (const sp of speech) {
    const a = Math.min(1, Math.max(0, (t - (sp.s - 0.15)) / 0.2));
    const b = Math.min(1, Math.max(0, (sp.e + 0.3 - t) / 0.3));
    v = Math.max(v, Math.min(a, b));
  }
  return v * v * (3 - 2 * v);
}

// Accent per word: a quick nod that peaks shortly after each word starts.
export function beat(speech: Speech[], t: number): number {
  let v = 0;
  for (const sp of speech) for (const w of sp.words) {
    const d = t - w.s;
    if (d >= 0 && d < 0.35) v = Math.max(v, Math.sin((d / 0.35) * Math.PI) * (w.w.length > 4 ? 1 : 0.6));
  }
  return v;
}

export function addPose(base: PoseState, bone: string, st: {r?: number; sx?: number; sy?: number; dx?: number; dy?: number}) {
  const b = (base[bone] ??= {});
  if (st.r) b.r = (b.r ?? 0) + st.r;
  if (st.sx) b.sx = (b.sx ?? 1) * st.sx;
  if (st.sy) b.sy = (b.sy ?? 1) * st.sy;
  if (st.dx) b.dx = (b.dx ?? 0) + st.dx;
  if (st.dy) b.dy = (b.dy ?? 0) + st.dy;
}
