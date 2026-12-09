import React from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {Puppet, useJson, useRig, type HandImg, type PoseState} from './Puppet';
import {handSwaps, type HandKey} from './hands';
import {addPose, beat, blink, mouthValue, noise, posedAngles, talkAmount, type Key, type PoseLib, type Speech} from './motion';

// Ben's pose library: degrees relative to the drawn base pose (arms open, "explaining").
// l = screen-left arm/leg, r = screen-right.
export const BEN_POSES: PoseLib = {
  rest:      {uparm_l: -27, fore_l: -84, hand_l: -6, uparm_r: 27, fore_r: 84, hand_r: 6},
  explain:   {uparm_l: -10, fore_l: -22, hand_l: 4, uparm_r: 10, fore_r: 22, hand_r: -4},
  open:      {},
  wave_r:    {uparm_l: -27, fore_l: -84, hand_l: -6, uparm_r: -92, fore_r: 30, hand_r: 4},
  present_r: {uparm_l: -27, fore_l: -84, hand_l: -6, uparm_r: -18, fore_r: 14, hand_r: -8},
  present_l: {uparm_l: 18, fore_l: -14, hand_l: 8, uparm_r: 27, fore_r: 84, hand_r: 6},
  shrug:     {uparm_l: -4, fore_l: -38, hand_l: -18, uparm_r: 4, fore_r: 38, hand_r: 18, head: -5},
  hips:      {uparm_l: -40, fore_l: -150, hand_l: -40, uparm_r: 40, fore_r: 150, hand_r: 40},
  stop_r:    {uparm_l: -27, fore_l: -84, hand_l: -6, uparm_r: -30, fore_r: -40, hand_r: -10},
};

export type BenPerf = {
  keys: Key[];
  speech: Speech[];
  headTurn?: {t: number; r: number}[];   // extra head tilt over time (look at R.O.B.I. etc.)
  wave?: [number, number][];             // waving windows (screen-right forearm oscillates)
  blinkAt?: number[];
  hands?: HandKey[];                     // hand shapes over time: relaxed, fist, point_up, point_cam, thumbs, stop, palm_up, two, three, ok, grip, wave
  seed?: number;
};

const PARENTS: Record<string, string | null> = {
  torso: null, head: 'torso', uparm_l: 'torso', fore_l: 'uparm_l', hand_l: 'fore_l',
  uparm_r: 'torso', fore_r: 'uparm_r', hand_r: 'fore_r', thigh_l: 'torso', shin_l: 'thigh_l', thigh_r: 'torso', shin_r: 'thigh_r',
};

const lerpKeys = (keys: {t: number; r: number}[] | undefined, t: number) => {
  if (!keys?.length) return 0;
  let v = keys[0].r;
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1], b = keys[i];
    if (t >= b.t) { v = b.r; continue; }
    if (t > a.t) { const u = (t - a.t) / (b.t - a.t); v = a.r + (b.r - a.r) * (u * u * (3 - 2 * u)); }
    break;
  }
  return v;
};

export const Ben: React.FC<{perf: BenPerf; height?: number}> = ({perf, height = 1000}) => {
  const rig = useRig('ben');
  const handLib = useJson<Record<string, HandImg>>('rig/hands/hands.json');
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (!rig) return null;
  const t = frame / fps;
  const seed = perf.seed ?? 3;

  const ang = posedAngles(BEN_POSES, perf.keys, t, PARENTS);
  const pose: PoseState = {};
  for (const [b, r] of Object.entries(ang)) pose[b] = {r};

  // breathing + weight shift: torso sways at the hips, legs counter-rotate so feet stay planted
  const talk = talkAmount(perf.speech, t);
  const bt = beat(perf.speech, t);
  const sway = noise(t * 0.35, seed) * 1.1 + Math.sin(t * 1.7) * 0.25;
  const breathe = Math.sin((t * 2 * Math.PI) / 3.3);
  addPose(pose, 'torso', {r: sway + talk * noise(t * 0.9, seed + 4) * 1.2, sy: 1 + breathe * 0.006, sx: 1 - breathe * 0.002});
  addPose(pose, 'thigh_l', {r: -sway - talk * noise(t * 0.9, seed + 4) * 1.2});
  addPose(pose, 'thigh_r', {r: -sway - talk * noise(t * 0.9, seed + 4) * 1.2});
  // head: idle drift, talk nods on word beats, directed tilts
  addPose(pose, 'head', {r: noise(t * 0.5, seed + 1) * 2 + bt * 3.2 * talk + lerpKeys(perf.headTurn, t) + Math.sin(t * 2.1) * 0.4});
  // arms: idle drift, gesture beats while talking (bigger on long words)
  for (const [b, k] of [['uparm_l', 1], ['uparm_r', -1], ['fore_l', 1.6], ['fore_r', -1.6]] as const) {
    addPose(pose, b, {r: noise(t * 0.6, seed + b.length) * 1.5 + k * bt * talk * 2.2});
  }
  // waving
  for (const [a, b] of perf.wave ?? []) {
    if (t < a || t > b) continue;
    const env = Math.min(1, (t - a) / 0.25, (b - t) / 0.25);
    addPose(pose, 'fore_r', {r: Math.sin((t - a) * 2 * Math.PI * 2.6) * 16 * env});
    addPose(pose, 'hand_r', {r: Math.sin((t - a) * 2 * Math.PI * 2.6 - 0.8) * 10 * env});
  }

  const m = mouthValue(perf.speech, t);
  const bl = blink(t, seed, perf.blinkAt);
  const scale = height / rig.size[1];
  const skin = rig.skin ?? [200, 140, 110];
  const lid = `rgb(${skin[0] + 30},${skin[1] + 22},${skin[2] + 18})`;

  return (
    <div style={{transform: `scale(${scale})`, transformOrigin: '50% 100%', width: rig.size[0], height: rig.size[1]}}>
      <Puppet
        rig={rig}
        pose={pose}
        hands={handSwaps(perf.hands, t, handLib, 'ben_hand_', 0.33, {l: 'hand_l', r: 'hand_r'})}
        variant={{head: {file: rig.parts.head.files.mouth_open, amount: Math.min(1, m * 1.4)}}}
        overlay={(n) =>
          n === 'head' && bl > 0.02
            ? (rig.eyes ?? []).map(([ex, ey], i) => {
                const [rx, ry] = rig.eye_r ?? [18, 13];
                return (
                  <div key={i} style={{position: 'absolute', left: ex - rx, top: ey - ry, width: rx * 2, height: ry * 2, borderRadius: '50%', overflow: 'hidden'}}>
                    {/* eyelid slides down; lash line at its edge */}
                    <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: `${bl * 104}%`,
                      background: `linear-gradient(${lid}, rgb(${skin[0]},${skin[1]},${skin[2]}))`,
                      borderBottom: `${2 + bl * 1.5}px solid rgba(45,25,20,0.9)`, borderRadius: '0 0 45% 45%'}} />
                  </div>
                );
              })
            : null
        }
      />
    </div>
  );
};
