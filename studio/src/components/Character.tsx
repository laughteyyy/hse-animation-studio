import React from 'react';
import {Img, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import type {CharPlacement, Episode, Speaker} from '../types';
import {H, W} from '../camera';

// Source sprite sizes vary per pose, but every pose shares one pixel scale,
// so a fixed scale factor keeps Ben's and R.O.B.I.'s size consistent between poses.
// Anchor = bottom-centre of the sprite (Ben's boots, R.O.B.I.'s jet glow).

const MOUTH_RATE = 7.5; // fallback flaps per second when no VO envelope exists

export function mouthOpen(ep: Episode, who: Speaker, frame: number, fps: number): boolean {
  const env = ep.mouth?.[who];
  if (env && env.length) return !!env[Math.min(frame, env.length - 1)];
  const t = frame / fps;
  for (const l of ep.lines) {
    if (l.speaker !== who || t < l.start || t > l.end) continue;
    for (const w of l.words) {
      if (t >= w.s && t <= w.e) return Math.floor((t - w.s) * MOUTH_RATE * 2) % 2 === 0;
    }
  }
  return false;
}

export const Character: React.FC<{
  who: Speaker; p: CharPlacement; ep: Episode; shotStart: number;
}> = ({who, p, ep, shotStart}) => {
  const frame = useCurrentFrame(); // global frame (Episode does not offset)
  const {fps} = useVideoConfig();
  const t = frame / fps;

  // current pose (pose changes inside a shot)
  let pose = p.pose;
  let poseSince = shotStart;
  for (const [at, ps] of p.poses ?? []) if (t >= at) { pose = ps; poseSince = at; }

  const open = mouthOpen(ep, who, frame, fps);
  let file: string;
  if (pose.endsWith('_static')) file = `${who}_${pose}.png`;
  else if (pose === 'thumbs' && (p.blinkAt ?? []).some((b) => t >= b && t < b + 0.16)) file = 'ben_thumbs_blink.png';
  else file = `${who}_${pose}_${open ? 'open' : 'closed'}.png`;

  // Pose pop: small squash-and-settle each time a pose appears.
  const pop = spring({frame: frame - Math.round(poseSince * fps), fps, config: {damping: 11, stiffness: 180, mass: 0.6}});
  const sx = 1 + (1 - pop) * 0.06;
  const sy = 1 - (1 - pop) * 0.06;

  // Idle life: breathing (Ben) / hover bob (R.O.B.I.), plus a tiny lift while talking.
  const breathe = Math.sin((t * 2 * Math.PI) / 2.8);
  const idleY = who === 'robi' ? Math.sin((t * 2 * Math.PI) / 2.2) * 12 : 0;
  const idleRot = who === 'robi' ? Math.sin((t * 2 * Math.PI) / 3.1) * 1.6 : breathe * 0.35;
  const breatheS = who === 'ben' ? 1 + breathe * 0.007 : 1;
  const talkLift = open ? -3 : 0;

  const scale = p.scale ?? (who === 'ben' ? 1 : 0.9);
  const baseY = (p.y ?? (who === 'ben' ? 0.93 : 0.62)) * H;
  const x = p.x * W;

  return (
    <>
      {/* contact shadow: grounds Ben on the floor; soft glow pool under R.O.B.I. */}
      <div style={{
        position: 'absolute', left: x - 170 * scale, top: baseY - 26 * scale + (who === 'robi' ? 120 * scale : 0),
        width: 340 * scale, height: 52 * scale, borderRadius: '50%',
        background: who === 'ben' ? 'radial-gradient(closest-side, rgba(20,14,8,0.45), rgba(20,14,8,0))'
          : 'radial-gradient(closest-side, rgba(70,230,255,0.28), rgba(70,230,255,0))',
        transform: `scaleX(${who === 'robi' ? 1 - idleY / 120 : 1})`,
      }} />
      <div style={{
        position: 'absolute', left: x, top: baseY + idleY + talkLift,
        transform: `translate(-50%, -100%) scale(${(p.flip ? -1 : 1) * scale * sx}, ${scale * sy * breatheS}) rotate(${idleRot}deg)`,
        transformOrigin: '50% 100%',
        filter: 'drop-shadow(0 10px 14px rgba(0,0,0,0.25))',
      }}>
        <Img src={staticFile(`assets/character/${who}/${file}`)} style={{display: 'block'}} />
      </div>
    </>
  );
};
