import React from 'react';
import {AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig, Easing} from 'remotion';
import '@fontsource/nunito/800.css';
import '@fontsource/nunito/900.css';
import '@fontsource/anton/400.css';
import {Ben, type BenPerf} from './rig/Ben';
import {Robi, type RobiPerf} from './rig/Robi';
import {Captions} from './components/Captions';
import type {Episode, Line} from './types';
import type {Speech} from './rig/motion';

// even word timing for the silent test (real episodes take timings from the VO)
function say(speaker: 'ben' | 'robi', text: string, s: number, e: number): Line {
  const ws = text.split(' ');
  const per = (e - s) / ws.length;
  return {speaker, start: s, end: e, words: ws.map((w, i) => ({w, s: s + i * per, e: s + (i + 0.85) * per}))};
}
const LINES: Line[] = [
  say('ben', 'Hey Robi! Check out my new moves!', 0.45, 2.15),
  say('robi', 'Whoa, Ben! You actually move now!', 2.55, 4.45),
];
const sp = (who: 'ben' | 'robi'): Speech[] => LINES.filter((l) => l.speaker === who).map((l) => ({s: l.start, e: l.end, words: l.words}));

const BEN: BenPerf = {
  keys: [{t: 0, pose: 'rest'}, {t: 0.3, pose: 'wave_r', dur: 0.5}, {t: 1.35, pose: 'explain', dur: 0.5}, {t: 2.35, pose: 'rest', dur: 0.6}, {t: 3.7, pose: 'shrug', dur: 0.55}],
  speech: sp('ben'),
  wave: [[0.55, 1.35]],
  headTurn: [{t: 0, r: 0}, {t: 2.3, r: 0}, {t: 2.7, r: 6}, {t: 4.3, r: 4}, {t: 4.8, r: 0}],
  blinkAt: [1.8, 4.1],
  hands: [{t: 0, l: 'relaxed', r: 'relaxed'}, {t: 0.35, r: 'wave'}, {t: 1.4, l: 'palm_up', r: 'palm_up'}, {t: 2.4, l: 'relaxed', r: 'relaxed'}, {t: 3.75, l: 'palm_up', r: 'palm_up'}],
};
const ROBI: RobiPerf = {
  keys: [{t: 0, pose: 'idle'}, {t: 2.45, pose: 'cheer', dur: 0.4}, {t: 3.4, pose: 'present', dur: 0.5}],
  speech: sp('robi'),
  eyes: [{t: 0, e: 'happy'}, {t: 2.4, e: 'surprised'}, {t: 3.35, e: 'star'}, {t: 4.3, e: 'happy'}],
  look: [{t: 0, x: -1, y: 0.2}, {t: 2.3, x: -0.4, y: 0}, {t: 3.3, x: 0, y: 0}],
  blinkAt: [1.1],
  screen: [{t: 0, mode: 'face'}, {t: 3.95, mode: 'count', to: 120, label: 'demo', dur: 0.8}],
  hands: [{t: 0, l: 'fist', r: 'present'}, {t: 2.45, l: 'fist', r: 'wave'}, {t: 3.45, l: 'open', r: 'thumbs'}],
};

export const RigTest: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const t = frame / fps;
  const k = interpolate(frame, [0, durationInFrames], [0, 1], {easing: Easing.bezier(0.33, 0, 0.2, 1)});
  const cam = {s: 1.04 + 0.08 * k, x: -20 * k, y: -30 * k};
  return (
    <AbsoluteFill style={{background: '#000', overflow: 'hidden'}}>
      <Img src={staticFile('assets/backgrounds/bg_produksi.jpg')} style={{position: 'absolute', width: 1080, height: 1920,
        transform: `translate(${cam.x * 0.6}px, ${cam.y * 0.6}px) scale(${1.06 + (cam.s - 1) * 0.6})`, filter: 'blur(1.5px)'}} />
      <AbsoluteFill style={{transform: `translate(${cam.x}px, ${cam.y}px) scale(${cam.s})`, transformOrigin: '50% 60%'}}>
        {/* contact shadows */}
        <div style={{position: 'absolute', left: 120, top: 1700, width: 420, height: 70, borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(20,14,8,0.5), rgba(20,14,8,0))'}} />
        <div style={{position: 'absolute', left: 120, top: 1740 - 1000, width: 420, height: 1000, display: 'flex', justifyContent: 'center', alignItems: 'flex-end'}}>
          <div style={{width: 803, height: 1091, flexShrink: 0, transformOrigin: '50% 100%'}}><Ben perf={BEN} height={1000} /></div>
        </div>
        <div style={{position: 'absolute', left: 560, top: 1120 - 470, width: 440, height: 470, display: 'flex', justifyContent: 'center', alignItems: 'flex-end'}}>
          <div style={{width: 438, height: 478, flexShrink: 0}}><Robi perf={ROBI} height={470} /></div>
        </div>
      </AbsoluteFill>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.35) 100%)'}} />
      <Captions ep={{lines: LINES} as unknown as Episode} />
      <div style={{position: 'absolute', left: 30, top: 30, color: 'rgba(255,255,255,0.6)', fontFamily: 'Nunito', fontWeight: 800, fontSize: 28}}>
        RIG TEST · {t.toFixed(1)}s
      </div>
    </AbsoluteFill>
  );
};
