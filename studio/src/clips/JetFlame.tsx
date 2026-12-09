// R.O.B.I.'s jet: a living flame drawn on top of the clip's own glow (screen blend), so every clip
// has the same bright, flickering jet. Placed at the tracked nozzle (clips.json "jet").
import React from 'react';
import {noise} from '../rig/motion';

export const JetFlame: React.FC<{x: number; y: number; w: number; t: number; intensity?: number; seed?: number}> = ({x, y, w, t, intensity = 1, seed = 3}) => {
  const fl = 1 + 0.16 * noise(t * 11, seed) + 0.06 * Math.sin(t * 52) + 0.04 * Math.sin(t * 31 + 1);
  const sway = noise(t * 3, seed + 7) * w * 0.06;
  const L = w * 1.55 * fl * intensity;
  const W = w * (1 - (fl - 1) * 0.35);
  const id = `jf${seed}`;
  // teardrop from the nozzle (0,0) down to the tip (sway, L)
  const drop = (ww: number, ll: number) =>
    `M ${-ww / 2} 0 C ${-ww / 2} ${ll * 0.45}, ${-ww * 0.12 + sway * 0.5} ${ll * 0.8}, ${sway} ${ll} C ${ww * 0.12 + sway * 0.5} ${ll * 0.8}, ${ww / 2} ${ll * 0.45}, ${ww / 2} 0 Z`;
  const sparks = Array.from({length: 7}, (_, i) => {
    const ph = ((t * (0.9 + i * 0.13) + i * 0.37) % 1);
    return {
      cx: (noise(i * 3.1 + Math.floor(t * (0.9 + i * 0.13) + i * 0.37), seed) * 0.6) * W + sway * ph,
      cy: L * (0.55 + ph * 0.9), r: w * (0.045 - ph * 0.03), o: (1 - ph) * 0.9,
    };
  });
  return (
    <svg style={{position: 'absolute', left: x - w * 1.6, top: y - w * 0.15, width: w * 3.2, height: L * 2.2 + w,
      overflow: 'visible', mixBlendMode: 'screen', pointerEvents: 'none'}}
      viewBox={`${-w * 1.6} ${-w * 0.15} ${w * 3.2} ${L * 2.2 + w}`}>
      <defs>
        <radialGradient id={`${id}g`} cx="50%" cy="20%" r="70%">
          <stop offset="0%" stopColor="rgba(120,240,255,0.75)" /><stop offset="100%" stopColor="rgba(40,180,255,0)" />
        </radialGradient>
        <linearGradient id={`${id}b`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e9feff" /><stop offset="35%" stopColor="#6ff0ff" /><stop offset="100%" stopColor="rgba(30,170,255,0)" />
        </linearGradient>
        <filter id={`${id}f`}><feGaussianBlur stdDeviation={w * 0.08} /></filter>
      </defs>
      <ellipse cx={sway * 0.5} cy={L * 0.45} rx={W * 0.95} ry={L * 0.75} fill={`url(#${id}g)`} filter={`url(#${id}f)`} opacity={0.9 * intensity} />
      <path d={drop(W * 0.92, L)} fill={`url(#${id}b)`} opacity={0.95} filter={`url(#${id}f)`} />
      <path d={drop(W * 0.5, L * 0.55)} fill="#ffffff" opacity={0.85} />
      {sparks.map((s, i) => <circle key={i} cx={s.cx} cy={s.cy} r={Math.max(0.5, s.r)} fill="#bff8ff" opacity={s.o * intensity} />)}
    </svg>
  );
};
