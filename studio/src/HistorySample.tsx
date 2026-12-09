// Sample film: "Every safety rule has a story" (history of workplace safety). Not an episode.
// Stop-motion on threes, motion clips for the characters, 2.5D sets, captions and motion graphics.
import React from 'react';
import {AbsoluteFill, Audio, Easing, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import '@fontsource/nunito/800.css';
import '@fontsource/nunito/900.css';
import '@fontsource/anton/400.css';
import {useJson} from './rig/Puppet';
import {ClipActor, type ClipItem} from './clips/ClipActor';
import {DepthBackground} from './components/DepthBackground';
import {StopMotion} from './components/StopMotion';
import {Captions} from './components/Captions';
import {HookTitle, InfoCard} from './components/Overlays';
import {C} from './camera';
import type {Episode, Line} from './types';

type TL = {lines: Line[]; durationSec: number};
const ease = Easing.bezier(0.33, 0, 0.2, 1);
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

function W(lines: Line[], li: number, prefix: string): number {
  const p = prefix.toLowerCase();
  const w = lines[li].words.find((x) => x.w.toLowerCase().replace(/[^a-z0-9]/g, '').startsWith(p));
  return w ? w.s : lines[li].start;
}

// ---------- shots -------------------------------------------------------------------------
type Shot = {from: number; bg: string; dark?: number; tr: 'cut' | 'zoom' | 'whip' | 'slide' | 'fade';
  cam: {s0: number; s1: number; fx: number; fy: number; dx?: number}; bgCam: {x0: number; x1: number; d0: number; d1: number}};

function shotsFor(L: Line[]): Shot[] {
  const at = (i: number) => L[i].start - 0.12;
  return [
    {from: 0, bg: 'bg_briefing_room', tr: 'cut', cam: {s0: 1.0, s1: 1.06, fx: 540, fy: 1200}, bgCam: {x0: -0.01, x1: 0.01, d0: 0.0, d1: 0.06}},
    {from: at(2), bg: 'bg_briefing_room', dark: 0.35, tr: 'zoom', cam: {s0: 1.05, s1: 1.0, fx: 540, fy: 1300}, bgCam: {x0: 0.02, x1: -0.02, d0: 0.06, d1: 0.02}},
    {from: at(5), bg: 'bg_production_night', dark: 0.45, tr: 'fade', cam: {s0: 1.0, s1: 1.04, fx: 540, fy: 1300}, bgCam: {x0: 0, x1: 0, d0: 0.0, d1: 0.08}},
    {from: at(7), bg: 'bg_workshop', tr: 'whip', cam: {s0: 1.45, s1: 1.6, fx: 330, fy: 900, dx: 120}, bgCam: {x0: -0.02, x1: 0.0, d0: 0.05, d1: 0.08}},
    {from: at(8), bg: 'bg_loading_dock', dark: 0.4, tr: 'slide', cam: {s0: 0.92, s1: 0.95, fx: 540, fy: 1750}, bgCam: {x0: 0.02, x1: -0.02, d0: 0.0, d1: 0.04}},
    {from: at(10), bg: 'bg_scaffold', tr: 'whip', cam: {s0: 1.0, s1: 1.05, fx: 540, fy: 1300}, bgCam: {x0: -0.02, x1: 0.02, d0: 0.02, d1: 0.05}},
    {from: at(12), bg: 'bg_canteen', tr: 'zoom', cam: {s0: 1.12, s1: 1.0, fx: 540, fy: 1300}, bgCam: {x0: 0, x1: 0, d0: 0.08, d1: 0.0}},
  ];
}

const TR_SEC = {cut: 0, zoom: 0.42, whip: 0.33, slide: 0.42, fade: 0.6};

const ShotView: React.FC<{shot: Shot; end: number; L: Line[]; ben: ClipItem[]; robi: ClipItem[]}> = ({shot, end, L, ben, robi}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = f / fps;
  const k = interpolate(t, [shot.from, end], [0, 1], {...clamp, easing: ease});
  const s = shot.cam.s0 + (shot.cam.s1 - shot.cam.s0) * k;
  const e = TR_SEC[shot.tr] ? interpolate(t, [shot.from, shot.from + TR_SEC[shot.tr]], [0, 1], {...clamp, easing: ease}) : 1;
  const enter: React.CSSProperties =
    shot.tr === 'zoom' ? {transform: `scale(${1.3 - 0.3 * e})`, opacity: e} :
    shot.tr === 'whip' ? {transform: `translateX(${(1 - e) * 1080}px)`, filter: `blur(${(1 - e) * 18}px)`} :
    shot.tr === 'slide' ? {transform: `translateY(${(1 - e) * 1920}px)`} :
    shot.tr === 'fade' ? {opacity: e} : {};
  return (
    <AbsoluteFill style={{overflow: 'hidden', ...enter}}>
      <DepthBackground name={shot.bg} blurFar={1.2}
        cam={{x: shot.bgCam.x0 + (shot.bgCam.x1 - shot.bgCam.x0) * k, y: 0, dolly: shot.bgCam.d0 + (shot.bgCam.d1 - shot.bgCam.d0) * k, zoom: 1.05, focus: 0.62}} />
      {shot.dark ? <AbsoluteFill style={{background: `rgba(8,12,24,${shot.dark})`}} /> : null}
      <AbsoluteFill style={{transformOrigin: `${shot.cam.fx}px ${shot.cam.fy}px`, transform: `translateX(${(shot.cam.dx ?? 0) * k}px) scale(${s})`}}>
        <div style={{position: 'absolute', left: 130, top: 1685, width: 400, height: 64, borderRadius: '50%',
          background: 'radial-gradient(closest-side, rgba(20,14,8,0.5), rgba(20,14,8,0))'}} />
        <ClipActor x={330} y={1710} height={930} track={ben} />
        <ClipActor x={800} y={1000} height={175} track={robi} />
      </AbsoluteFill>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 50%, rgba(0,0,0,0.42) 100%)'}} />
    </AbsoluteFill>
  );
};

// ---------- motion graphics ------------------------------------------------------------------
const YearCard: React.FC<{at: number; end: number; year: number; title: string; sub: string; serious?: boolean}> = ({at, end, year, title, sub, serious}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = f / fps;
  if (t < at || t > end) return null;
  const p = spring({frame: f - Math.round(at * fps), fps, config: serious ? {damping: 30, stiffness: 90} : {damping: 11, stiffness: 180}});
  const cnt = interpolate(t, [at, at + 0.7], [year - (serious ? 0 : 40), year], {...clamp, easing: ease});
  const out = interpolate(t, [end - 0.25, end], [1, 0], clamp);
  const subP = spring({frame: f - Math.round((at + 0.35) * fps), fps, config: {damping: 14, stiffness: 160}});
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: 150, textAlign: 'center', opacity: out}}>
      <div style={{fontFamily: 'Anton', fontSize: 250, lineHeight: 1, color: serious ? '#E8E2D6' : C.cream,
        WebkitTextStroke: `10px ${C.navy}`, paintOrder: 'stroke fill', textShadow: '0 14px 0 rgba(0,0,0,0.35)',
        transform: `translateY(${(1 - p) * -60}px) scale(${0.7 + 0.3 * p})`, opacity: Math.min(1, p * 1.5)}}>{Math.round(cnt)}</div>
      <div style={{display: 'inline-block', marginTop: 10, background: serious ? 'rgba(20,24,36,0.85)' : C.orange, color: '#fff',
        fontFamily: 'Nunito', fontWeight: 900, fontSize: 50, padding: '10px 30px', borderRadius: 18,
        transform: `scale(${subP})`}}>{title}</div>
      <div style={{marginTop: 14, fontFamily: 'Nunito', fontWeight: 800, fontSize: 38, color: '#fff', opacity: subP,
        textShadow: '0 3px 8px rgba(0,0,0,0.7)'}}>{sub}</div>
    </div>
  );
};

const Timeline: React.FC<{start: number; end: number; items: {at: number; year: string; text: string}[]}> = ({start, end, items}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = f / fps;
  if (t < start || t > end) return null;
  const out = interpolate(t, [end - 0.25, end], [1, 0], clamp);
  const lastAt = items[items.length - 1].at;
  const lineH = interpolate(t, [start, lastAt + 0.4], [0, 1], {...clamp, easing: ease});
  return (
    <div style={{position: 'absolute', left: 70, top: 130, width: 940, opacity: out}}>
      <div style={{position: 'absolute', left: 58, top: 40, width: 10, height: `${lineH * (items.length - 1) * 150}px`, background: C.orange, borderRadius: 5}} />
      {items.map((it, i) => {
        const p = spring({frame: f - Math.round(it.at * fps), fps, config: {damping: 12, stiffness: 200}});
        if (t < it.at) return null;
        return (
          <div key={i} style={{position: 'absolute', left: 0, top: i * 150, display: 'flex', alignItems: 'center', gap: 26,
            transform: `translateX(${(1 - p) * -80}px)`, opacity: Math.min(1, p * 1.6)}}>
            <div style={{width: 126, height: 92, borderRadius: 22, background: C.orange, border: '6px solid #fff', color: '#fff',
              fontFamily: 'Anton', fontSize: 48, display: 'flex', alignItems: 'center', justifyContent: 'center',
              transform: `scale(${0.6 + 0.4 * p})`, boxShadow: '0 10px 22px rgba(0,0,0,0.35)'}}>{it.year}</div>
            <div style={{background: 'rgba(255,248,236,0.95)', color: C.navy, fontFamily: 'Nunito', fontWeight: 900, fontSize: 40,
              padding: '14px 26px', borderRadius: 18, maxWidth: 760, boxShadow: '0 10px 22px rgba(0,0,0,0.3)'}}>{it.text}</div>
          </div>
        );
      })}
    </div>
  );
};

const EndTitle: React.FC<{at: number}> = ({at}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (f / fps < at) return null;
  const words = ['Think safe.', 'Work smart.', 'Go home with a big smile!'];
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: 170, textAlign: 'center'}}>
      {words.map((w, i) => {
        const p = spring({frame: f - Math.round((at + i * 0.55) * fps), fps, config: {damping: 10, stiffness: 200}});
        return <div key={i} style={{fontFamily: 'Nunito', fontWeight: 900, fontSize: i === 2 ? 62 : 92, lineHeight: 1.15,
          color: i === 2 ? C.ben : '#fff', WebkitTextStroke: '10px #0B1022', paintOrder: 'stroke fill',
          transform: `translateY(${(1 - p) * 50}px) scale(${p})`}}>{w}</div>;
      })}
    </div>
  );
};

// ---------- film ---------------------------------------------------------------------------
export const HistorySample: React.FC = () => {
  const tl = useJson<TL>('episodes/sample_history/timeline.json');
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (!tl) return null;
  const L = tl.lines;
  const t = f / fps;
  const shots = shotsFor(L);

  // performance: talk while speaking, listen otherwise; a few reactions
  const ben: ClipItem[] = [{t: 0, clip: 'ben_talk_hype'}];
  const robi: ClipItem[] = [{t: 0, clip: 'robi_listen'}];
  L.forEach((l, i) => {
    const s = Math.max(0, l.start - 0.15);
    if (l.speaker === 'ben') {
      ben.push({t: s, clip: i === 0 ? 'ben_talk_hype' : i === 12 ? 'ben_salute' : 'ben_talk'});
      robi.push({t: s, clip: i === 12 ? 'robi_spin' : 'robi_listen'});
    } else {
      robi.push({t: s, clip: i % 2 ? 'robi_explain' : 'robi_talk'});
      ben.push({t: s, clip: 'ben_listen'});
    }
  });
  ben.push({t: W(L, 5, '146'), clip: 'ben_surprised'});
  ben.push({t: W(L, 5, '146') + 2.2, clip: 'ben_listen'});
  ben.sort((a, b) => a.t - b.t); robi.sort((a, b) => a.t - b.t);
  const dedupe = (tr: ClipItem[]) => tr.filter((x, i) => i === 0 || x.clip !== tr[i - 1].clip);
  const benT = dedupe(ben), robiT = dedupe(robi);

  const sfx = (name: string, at: number, vol = 0.5) => (
    <Sequence key={`${name}${at}`} from={Math.round(at * fps)} layout="none"><Audio src={staticFile(`episodes/demo/sfx/${name}.wav`)} volume={vol} /></Sequence>
  );
  const ep = {lines: L} as unknown as Episode;

  return (
    <AbsoluteFill style={{background: '#000'}}>
      {/* the world: shot on threes (8 pictures a second), hand-made jitter */}
      <StopMotion step={3} boil={1.6}>
        {shots.map((sh, i) => {
          const next = shots[i + 1];
          const end = next ? next.from + TR_SEC[next.tr] : tl.durationSec;
          if (t < sh.from || t > end) return null;
          return <ShotView key={i} shot={sh} end={end} L={L} ben={benT} robi={robiT} />;
        })}
      </StopMotion>
      {/* graphics: on twos, no jitter, so text stays readable */}
      <StopMotion step={2} boil={0}>
        <HookTitle title={{text: 'Who invented safety rules?', highlight: ['safety', 'rules?'], until: L[1].end}} />
        <YearCard at={W(L, 2, '1700')} end={L[4].end + 0.3} year={1700} title="Bernardino Ramazzini" sub="father of occupational medicine" />
        <YearCard serious at={W(L, 5, '1911')} end={L[6].end + 0.3} year={1911} title="Triangle factory fire, New York" sub="146 workers lost their lives" />
        <Timeline start={L[8].start - 0.1} end={L[9].end + 0.5} items={[
          {at: W(L, 8, '1919'), year: '1919', text: 'ILO founded'},
          {at: W(L, 8, '1970'), year: '1970', text: 'US OSH Act · Indonesia Law No. 1/1970'},
          {at: W(L, 9, '1974'), year: '1974', text: 'UK Health and Safety at Work Act'},
          {at: W(L, 9, '2018'), year: '2018', text: 'ISO 45001, one world standard'},
        ]} />
        <InfoCard card={{start: L[11].start - 0.1, end: L[11].end + 0.6, title: 'Safety today = you', items: [
          {text: 'Check it', at: W(L, 11, 'check'), mark: 'check'},
          {text: 'Speak up', at: W(L, 11, 'speak'), mark: 'check'},
          {text: 'Stop if it is unsafe', at: W(L, 11, 'stop'), mark: 'check'},
        ]}} />
        <EndTitle at={L[12].start} />
      </StopMotion>
      <Captions ep={ep} />
      {/* sound design (placeholder effects; voices and music come later) */}
      {shots.slice(1).filter((s) => s.tr === 'whip' || s.tr === 'zoom' || s.tr === 'slide').map((s) => sfx('whoosh', s.from, 0.45))}
      {sfx('pop', W(L, 2, '1700'), 0.5)}
      {sfx('tick', W(L, 8, '1919'), 0.6)}{sfx('tick', W(L, 8, '1970'), 0.6)}{sfx('tick', W(L, 9, '1974'), 0.6)}{sfx('tick', W(L, 9, '2018'), 0.6)}
      {sfx('ding', W(L, 11, 'check') + 0.35, 0.5)}{sfx('ding', W(L, 11, 'speak') + 0.35, 0.5)}{sfx('ding', W(L, 11, 'stop') + 0.35, 0.5)}
      {sfx('pop', L[12].start, 0.5)}
    </AbsoluteFill>
  );
};
