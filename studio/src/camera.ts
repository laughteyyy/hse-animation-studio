import {Easing, interpolate} from 'remotion';
import type {CamPreset, Shot} from './types';

export const W = 1080;
export const H = 1920;
export const FPS = 30;

// Brand palette (navy + orange) and the two speaker colours used by captions.
export const C = {
  navy: '#0E1B3D',
  navy2: '#1C2E5E',
  orange: '#FF7A1A',
  cream: '#FFF8EC',
  ben: '#FFC531',     // Ben's active word: warm yellow
  robi: '#43E4F2',    // R.O.B.I.'s active word: his cyan eyes
  good: '#22B86A',
  bad: '#E5372F',
};

export const ease = Easing.bezier(0.33, 0, 0.2, 1);

type Cam = {scale: number; x: number; y: number; ox: number; oy: number};

// Default character anchor points, used as camera focus.
export const BEN_FACE = {x: 0.3 * W, y: 0.47 * H};
export const ROBI_FACE = {x: 0.72 * W, y: 0.5 * H};

const P: Record<CamPreset, (s: Shot) => [Cam, Cam]> = {
  'push-in': () => [c(1.0, 0, 0), c(1.1, 0, -10)],
  'pull-out': () => [c(1.14, 0, -10), c(1.0, 0, 0)],
  'drift-left': () => [c(1.08, 40, 0), c(1.1, -40, 0)],
  'drift-right': () => [c(1.08, -40, 0), c(1.1, 40, 0)],
  rise: () => [c(1.08, 0, 50), c(1.1, 0, -40)],
  'focus-ben': (s) => focus(s, 'ben', 1.55, 1.62),
  'focus-robi': (s) => focus(s, 'robi', 1.6, 1.68),
  'focus-ben-push': (s) => focus(s, 'ben', 1.4, 1.75),
  'focus-robi-push': (s) => focus(s, 'robi', 1.45, 1.85),
};

function c(scale: number, x: number, y: number, ox = W / 2, oy = H / 2): Cam {
  return {scale, x, y, ox, oy};
}

function focus(s: Shot, who: 'ben' | 'robi', a: number, b: number): [Cam, Cam] {
  const p = who === 'ben' ? s.ben : s.robi;
  const fx = p ? p.x * W : who === 'ben' ? BEN_FACE.x : ROBI_FACE.x;
  // Ben's face sits high on a full-body sprite; R.O.B.I.'s at his centre.
  const fy = who === 'ben' ? (p?.y ?? 0.93) * H - 880 * (p?.scale ?? 1) : (p?.y ?? 0.62) * H - 300 * (p?.scale ?? 0.9);
  // Move the face toward the upper-middle third, clear of the caption band.
  const tx = W / 2 - fx;
  const ty = H * 0.4 - fy;
  return [c(a, tx * 0.9, ty * 0.9, fx, fy), c(b, tx, ty, fx, fy)];
}

export function camAt(shot: Shot, t: number): Cam {
  const [a, b] = P[shot.cam](shot);
  const k = interpolate(t, [shot.start, shot.end], [0, 1], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease,
  });
  const mix = (u: number, v: number) => u + (v - u) * k;
  return {scale: mix(a.scale, b.scale), x: mix(a.x, b.x), y: mix(a.y, b.y), ox: a.ox, oy: a.oy};
}

// Decaying shake after each impact time.
export function shakeAt(times: number[] | undefined, t: number): {x: number; y: number; r: number} {
  let x = 0, y = 0, r = 0;
  for (const s of times ?? []) {
    const d = t - s;
    if (d < 0 || d > 0.4) continue;
    const amp = (1 - d / 0.4) ** 2;
    x += Math.sin(d * 90) * 14 * amp;
    y += Math.cos(d * 75) * 10 * amp;
    r += Math.sin(d * 60) * 0.6 * amp;
  }
  return {x, y, r};
}
