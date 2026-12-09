import React from 'react';
import {staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Puppet, useJson, useRig, type HandImg, type PoseState} from './Puppet';
import {handSwaps, type HandKey} from './hands';
import {addPose, beat, blink, mouthValue, noise, posedAngles, talkAmount, type Key, type PoseLib, type Speech} from './motion';

export const ROBI_POSES: PoseLib = {
  idle:      {arm_r: 38, arm_l: 4},
  present:   {arm_r: 0, arm_l: 4},
  wave_r:    {arm_r: -58, arm_l: 4},
  cheer:     {arm_r: -30, arm_l: 45},
  point_r:   {arm_r: -12, arm_l: 4},
  think:     {arm_r: 60, arm_l: 40},
};

export type Eyes = 'happy' | 'open' | 'surprised' | 'angry' | 'heart' | 'sad' | 'star';
export type RobiPerf = {
  keys: Key[];
  speech: Speech[];
  eyes: {t: number; e: Eyes}[];
  look?: {t: number; x: number; y: number}[];   // eye glance, -1..1
  wave?: [number, number][];
  blinkAt?: number[];
  hands?: HandKey[];   // open, fist, point_up, thumbs, wave, peace, present
  // screen modes: the face screen turns into a little display (stats, charts, signs)
  screen?: ScreenKey[];
  seed?: number;
};

export type ScreenKey =
  | {t: number; mode: 'face'}
  | {t: number; mode: 'count'; to: number; from?: number; suffix?: string; label?: string; dur?: number}
  | {t: number; mode: 'bars'; values: number[]; label?: string; highlight?: number}
  | {t: number; mode: 'warn'; label?: string}
  | {t: number; mode: 'check'; label?: string};

const PARENTS: Record<string, string | null> = {body: null, head: 'body', arm_l: 'body', arm_r: 'body', hand_l: 'arm_l', hand_r: 'arm_r', jet: 'body'};

const at = <T,>(keys: {t: number}[], t: number) => { let k = keys[0]; for (const x of keys) if (t >= x.t) k = x; return k as T; };

function EyeShape({e, color, w}: {e: Eyes; color: string; w: number}) {
  const s = w / 60; // eye drawn in a 60 x 46 box
  const stroke = {fill: 'none', stroke: color, strokeWidth: 11 * s, strokeLinecap: 'round' as const};
  const fill = {fill: color};
  switch (e) {
    case 'happy': return <path d={`M ${-22 * s} ${8 * s} Q 0 ${-26 * s} ${22 * s} ${8 * s}`} {...stroke} />;
    case 'sad': return <path d={`M ${-22 * s} ${-6 * s} Q 0 ${16 * s} ${22 * s} ${-6 * s}`} {...stroke} />;
    case 'open': return <rect x={-13 * s} y={-19 * s} width={26 * s} height={38 * s} rx={13 * s} {...fill} />;
    case 'surprised': return <circle r={17 * s} {...stroke} strokeWidth={8 * s} />;
    case 'angry': return <path d={`M ${-20 * s} ${-12 * s} L ${20 * s} ${2 * s} L ${18 * s} ${12 * s} L ${-20 * s} ${4 * s} Z`} {...fill} />;
    case 'heart': return <path transform={`scale(${s * 1.1})`} d="M0 16 C -26 -2 -18 -22 0 -10 C 18 -22 26 -2 0 16 Z" {...fill} />;
    case 'star': return <path transform={`scale(${s * 1.05})`} d="M0 -20 L6 -6 L21 -6 L9 3 L13 18 L0 9 L-13 18 L-9 3 L-21 -6 L-6 -6 Z" {...fill} />;
  }
}

export const Robi: React.FC<{perf: RobiPerf; height?: number}> = ({perf, height = 480}) => {
  const rig = useRig('robi');
  const handLib = useJson<Record<string, HandImg>>('rig/hands/hands.json');
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (!rig) return null;
  const t = frame / fps;
  const seed = perf.seed ?? 7;

  const ang = posedAngles(ROBI_POSES, perf.keys, t, PARENTS, 0.06);
  const pose: PoseState = {};
  for (const [b, r] of Object.entries(ang)) pose[b] = {r};
  const talk = talkAmount(perf.speech, t);
  const bt = beat(perf.speech, t);

  // hover: bob + tilt; head lags the body a little; arms float with their own phase
  const bob = Math.sin(t * 2 * Math.PI / 2.1) * 9 + noise(t * 0.7, seed) * 3;
  addPose(pose, 'body', {dy: bob, r: Math.sin(t * 2 * Math.PI / 2.9) * 2.2 + noise(t * 0.4, seed + 2) * 1.5});
  addPose(pose, 'head', {r: Math.sin(t * 2 * Math.PI / 2.1 - 0.6) * 2 + bt * talk * 3.5 + noise(t * 0.5, seed + 3) * 1.5, dy: -Math.sin(t * 2 * Math.PI / 2.1 - 0.9) * 2});
  addPose(pose, 'arm_l', {r: Math.sin(t * 2 * Math.PI / 1.8 + 1) * 6 + bt * talk * 6, dy: Math.sin(t * 2 * Math.PI / 2.1 + 0.8) * 4});
  addPose(pose, 'arm_r', {r: Math.sin(t * 2 * Math.PI / 1.9 + 2) * 5 - bt * talk * 7, dy: Math.sin(t * 2 * Math.PI / 2.1 + 1.6) * 4});
  for (const [a, b] of perf.wave ?? []) {
    if (t < a || t > b) continue;
    const env = Math.min(1, (t - a) / 0.2, (b - t) / 0.2);
    addPose(pose, 'arm_r', {r: Math.sin((t - a) * 2 * Math.PI * 3) * 18 * env});
  }
  // jet: flame breathes
  const flick = 1 + Math.sin(t * 47) * 0.04 + noise(t * 9, seed + 5) * 0.06;
  addPose(pose, 'jet', {sy: flick, sx: 1 - (flick - 1) * 0.5});

  // face
  const eyeKey = at<{t: number; e: Eyes}>(perf.eyes, t);
  const sinceEye = t - eyeKey.t;
  const pop = sinceEye < 0.22 ? 0.7 + 0.3 * Math.min(1, sinceEye / 0.12) + Math.sin(Math.min(1, sinceEye / 0.22) * Math.PI) * 0.12 : 1;
  const bl = blink(t, seed, perf.blinkAt);
  const look = perf.look?.length ? at<{t: number; x: number; y: number}>(perf.look, t) : {x: 0, y: 0};
  const m = mouthValue(perf.speech, t);
  const [ex0, ey0, ex1, ey1] = rig.screen!;
  const sw = ex1 - ex0, sh = ey1 - ey0;
  const c = rig.eye_color ?? [70, 230, 245];
  const col = `rgb(${c[0]},${c[1]},${c[2]})`;
  const glow = `drop-shadow(0 0 ${sw * 0.025}px ${col}) drop-shadow(0 0 ${sw * 0.07}px rgba(${c[0]},${c[1]},${c[2]},0.7))`;
  const scale = height / rig.size[1];

  const scrKey = (perf.screen?.length ? at<ScreenKey>(perf.screen, t) : {t: 0, mode: 'face'}) as ScreenKey;
  const sinceScr = t - scrKey.t;
  // glitch wipe for 0.18 s whenever the screen changes
  const glitch = sinceScr < 0.18 ? 1 - sinceScr / 0.18 : 0;
  const ease = (x: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
  const label = (txt?: string) => txt ? (
    <text x={sw / 2} y={sh * 0.9} textAnchor="middle" fill={col} style={{fontFamily: 'Nunito', fontWeight: 900, fontSize: sh * 0.13, letterSpacing: 1}}>{txt.toUpperCase()}</text>
  ) : null;
  let display: React.ReactNode = null;
  if (scrKey.mode === 'count') {
    const k = ease(sinceScr / (scrKey.dur ?? 0.9));
    const v = Math.round((scrKey.from ?? 0) + (scrKey.to - (scrKey.from ?? 0)) * k);
    display = (<g>
      <text x={sw / 2} y={sh * (scrKey.label ? 0.6 : 0.68)} textAnchor="middle" fill={col} style={{fontFamily: 'Anton', fontSize: sh * 0.5}}>{v}{scrKey.suffix ?? ''}</text>
      {label(scrKey.label)}
    </g>);
  } else if (scrKey.mode === 'bars') {
    const n = scrKey.values.length, max = Math.max(...scrKey.values), bw = (sw * 0.7) / n;
    display = (<g>
      {scrKey.values.map((v, i) => {
        const k = ease((sinceScr - i * 0.08) / 0.5);
        const h = (sh * 0.5 * v) / max * k;
        return <rect key={i} x={sw * 0.15 + i * bw + bw * 0.15} y={sh * 0.7 - h} width={bw * 0.7} height={h} rx={bw * 0.12}
          fill={col} opacity={scrKey.highlight === undefined || scrKey.highlight === i ? 1 : 0.45} />;
      })}
      {label(scrKey.label)}
    </g>);
  } else if (scrKey.mode === 'warn' || scrKey.mode === 'check') {
    const k = ease(sinceScr / 0.3), pulse = 1 + Math.sin(sinceScr * 10) * 0.04;
    const c2 = scrKey.mode === 'warn' ? '#FFC531' : col;
    display = (<g transform={`translate(${sw / 2}, ${sh * 0.45}) scale(${k * pulse})`}>
      {scrKey.mode === 'warn'
        ? <g><path d={`M 0 ${-sh * 0.3} L ${sh * 0.3} ${sh * 0.22} L ${-sh * 0.3} ${sh * 0.22} Z`} fill="none" stroke={c2} strokeWidth={sh * 0.06} strokeLinejoin="round" />
            <rect x={-sh * 0.025} y={-sh * 0.12} width={sh * 0.05} height={sh * 0.18} rx={sh * 0.02} fill={c2} /><circle cy={sh * 0.12} r={sh * 0.03} fill={c2} /></g>
        : <path d={`M ${-sh * 0.22} 0 L ${-sh * 0.06} ${sh * 0.16} L ${sh * 0.26} ${-sh * 0.2}`} fill="none" stroke={c2} strokeWidth={sh * 0.08} strokeLinecap="round" strokeLinejoin="round" />}
    </g>);
    display = <g>{display}{label(scrKey.label)}</g>;
  }

  const face = (
    <div style={{position: 'absolute', left: ex0, top: ey0, width: sw, height: sh,
      WebkitMaskImage: `url(${staticFile('rig/robi/screen_mask.png')})`, WebkitMaskSize: '100% 100%',
      maskImage: `url(${staticFile('rig/robi/screen_mask.png')})`, maskSize: '100% 100%',
      background: 'radial-gradient(120% 100% at 45% 30%, #1d2733 0%, #0b1016 55%, #05080c 100%)'}}>
      {/* glass reflection */}
      <div style={{position: 'absolute', left: '8%', top: '6%', width: '38%', height: '22%', borderRadius: '50%',
        background: 'linear-gradient(160deg, rgba(255,255,255,0.18), rgba(255,255,255,0))', transform: 'rotate(-8deg)'}} />
      <svg width={sw} height={sh} style={{position: 'absolute', left: 0, top: 0, filter: glow, overflow: 'visible',
        transform: glitch ? `translateX(${Math.sin(t * 90) * glitch * sw * 0.04}px)` : undefined, opacity: 1 - glitch * 0.35}}>
        {scrKey.mode !== 'face' ? display : null}
        {scrKey.mode === 'face' && [0.29, 0.71].map((fx, i) => (
          <g key={i} transform={`translate(${sw * fx + look.x * sw * 0.05}, ${sh * 0.47 + look.y * sh * 0.06}) scale(${pop}, ${pop * Math.max(0.12, 1 - bl)})`}>
            <EyeShape e={eyeKey.e} color={col} w={sw * 0.3} />
          </g>
        ))}
        {/* mouth: a small smile that opens into a rounded shape with the voice */}
        <g opacity={scrKey.mode === 'face' ? 1 : 0} transform={`translate(${sw * 0.5 + look.x * sw * 0.03}, ${sh * 0.8})`}>
          {m > 0.05 ? (
            <path d={`M ${-sw * 0.075} 0 Q 0 ${sh * (0.03 + 0.17 * m)} ${sw * 0.075} 0 Z`} fill={col} />
          ) : (
            <path d={`M ${-sw * 0.06} ${-sh * 0.01} Q 0 ${sh * 0.05} ${sw * 0.06} ${-sh * 0.01}`} fill="none" stroke={col}
              strokeWidth={sw * 0.022} strokeLinecap="round" opacity={eyeKey.e === 'sad' || eyeKey.e === 'angry' ? 0 : 0.9} />
          )}
        </g>
      </svg>
      {glitch > 0 ? <div style={{position: 'absolute', left: 0, right: 0, top: `${(1 - glitch) * 100}%`, height: '14%', background: `rgba(${c[0]},${c[1]},${c[2]},0.35)`}} /> : null}
      {/* faint scanlines */}
      <div style={{position: 'absolute', inset: 0, background: 'repeating-linear-gradient(0deg, rgba(255,255,255,0.025) 0 2px, transparent 2px 5px)'}} />
    </div>
  );

  return (
    <div style={{transform: `scale(${scale})`, transformOrigin: '50% 100%', width: rig.size[0], height: rig.size[1], position: 'relative'}}>
      {/* jet glow pool */}
      <div style={{position: 'absolute', left: rig.size[0] / 2 - 90, top: rig.size[1] - 40 + bob, width: 180, height: 60, borderRadius: '50%',
        background: `radial-gradient(closest-side, rgba(${c[0]},${c[1]},${c[2]},${0.45 * flick}), rgba(${c[0]},${c[1]},${c[2]},0))`, filter: 'blur(4px)'}} />
      <Puppet rig={rig} pose={pose} overlay={(n) => (n === 'head' ? face : null)}
        hands={handSwaps(perf.hands, t, handLib, 'robi_hand_', 0.2, {l: 'hand_l', r: 'hand_r'})} />
    </div>
  );
};
