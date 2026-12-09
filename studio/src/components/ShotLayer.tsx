import React from 'react';
import {AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import type {Episode, Shot, Transition} from '../types';
import {C, H, W, camAt, ease, shakeAt} from '../camera';
import {Character} from './Character';

export const TRANS_SEC: Record<Transition, number> = {
  cut: 0, 'whip-left': 0.27, 'whip-right': 0.27, 'slide-up': 0.33, zoom: 0.33, wipe: 0.4, fade: 0.4,
};

// Entrance styling for a shot that is coming in over the previous one.
function entrance(tr: Transition, k: number): React.CSSProperties {
  const e = ease(k);
  switch (tr) {
    case 'whip-left': return {transform: `translateX(${(1 - e) * W}px)`, filter: `blur(${(1 - e) * 24}px)`};
    case 'whip-right': return {transform: `translateX(${-(1 - e) * W}px)`, filter: `blur(${(1 - e) * 24}px)`};
    case 'slide-up': return {transform: `translateY(${(1 - e) * H}px)`};
    case 'zoom': return {transform: `scale(${1.35 - 0.35 * e})`, opacity: Math.min(1, k * 2.2), filter: `blur(${(1 - e) * 12}px)`};
    case 'wipe': return {clipPath: `polygon(0 0, ${e * 140}% 0, ${e * 140 - 40}% 100%, 0 100%)`};
    case 'fade': return {opacity: e};
    default: return {};
  }
}

export const ShotLayer: React.FC<{shot: Shot; ep: Episode}> = ({shot, ep}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const tr = shot.transition ?? 'cut';
  const k = TRANS_SEC[tr] ? interpolate(t, [shot.start, shot.start + TRANS_SEC[tr]], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}) : 1;

  const cam = camAt(shot, t);
  const sh = shakeAt(shot.shake, t);
  const focusShot = shot.cam.startsWith('focus');
  const blur = shot.bgBlur ?? (focusShot ? 3 : 0);

  // Background moves at 70 % of the camera (parallax) and is over-scaled so edges never show.
  const bgScale = 1.08 * (1 + (cam.scale - 1) * 0.7);
  const bgStyle: React.CSSProperties = {
    position: 'absolute', inset: 0,
    transform: `translate(${cam.x * 0.7 + sh.x}px, ${cam.y * 0.7 + sh.y}px) scale(${bgScale})`,
    transformOrigin: `${cam.ox}px ${cam.oy}px`,
    filter: blur ? `blur(${blur}px)` : undefined,
  };

  return (
    <AbsoluteFill style={{overflow: 'hidden', ...entrance(tr, k)}}>
      {shot.bg === 'plain' ? (
        <AbsoluteFill style={{background: `radial-gradient(circle at 50% 35%, ${C.navy2}, ${C.navy})`}} />
      ) : (
        <Img src={staticFile(`assets/backgrounds/${shot.bg}.jpg`)} style={{...bgStyle, width: W, height: H, objectFit: 'cover'}} />
      )}
      <AbsoluteFill style={{
        transform: `translate(${cam.x + sh.x}px, ${cam.y + sh.y}px) scale(${cam.scale}) rotate(${sh.r}deg)`,
        transformOrigin: `${cam.ox}px ${cam.oy}px`,
      }}>
        {shot.ben && <Character who="ben" p={shot.ben} ep={ep} shotStart={shot.start} />}
        {shot.robi && <Character who="robi" p={shot.robi} ep={ep} shotStart={shot.start} />}
      </AbsoluteFill>
      {/* soft vignette keeps captions readable and adds depth */}
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.35) 100%)'}} />
    </AbsoluteFill>
  );
};
