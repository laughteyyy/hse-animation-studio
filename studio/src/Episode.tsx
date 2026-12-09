import React from 'react';
import {AbsoluteFill, Audio, Sequence, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import '@fontsource/nunito/800.css';
import '@fontsource/nunito/900.css';
import '@fontsource/anton/400.css';
import type {Episode as Ep, SfxMap} from './types';
import {ShotLayer, TRANS_SEC} from './components/ShotLayer';
import {Captions} from './components/Captions';
import {HookTitle, InfoCard, RecapView, StickerView} from './components/Overlays';

const fontHandle = delayRender('fonts');
Promise.all([
  document.fonts.load('900 80px Nunito'), document.fonts.load('800 50px Nunito'), document.fonts.load('40px Anton'),
]).then(() => continueRender(fontHandle)).catch(() => continueRender(fontHandle));

// Sound cues follow the visuals automatically: no SFX file -> no cue.
function sfxEvents(ep: Ep): {t: number; key: keyof SfxMap}[] {
  const ev: {t: number; key: keyof SfxMap}[] = [];
  for (const s of ep.shots) if (s.transition?.startsWith('whip') || s.transition === 'zoom') ev.push({t: s.start, key: 'whoosh'});
  for (const c of ep.cards ?? []) { ev.push({t: c.start, key: 'whoosh'}); c.items.forEach((i) => { ev.push({t: i.at, key: 'tick'}); if (i.mark === 'check') ev.push({t: i.markAt ?? i.at + 0.35, key: 'ding'}); }); }
  for (const s of ep.stickers ?? []) ev.push({t: s.at, key: s.style.startsWith('stamp') ? 'stamp' : 'pop'});
  for (const r of ep.recap?.items ?? []) ev.push({t: r.at, key: 'tick'});
  return ev.filter((e) => ep.sfx?.[e.key]);
}

// BGM volume per frame: ducked under speech with a fast attack and slow release.
function duckCurve(ep: Ep, fps: number, frames: number): number[] {
  const base = ep.bgm?.volume ?? 0.3;
  const duck = Math.pow(10, -(ep.bgm?.duckDb ?? 12) / 20);
  const out: number[] = [];
  let g = 1;
  for (let f = 0; f < frames; f++) {
    const t = f / fps;
    const talking = ep.lines.some((l) => t >= l.start - 0.08 && t <= l.end + 0.12);
    const target = talking ? duck : 1;
    g += (target - g) * (target < g ? 0.35 : 0.06);
    out.push(base * g);
  }
  // gentle fade in/out at the edges
  return out.map((v, f) => v * Math.min(1, f / (fps * 0.5), (frames - f) / (fps * 1.2)));
}

export const Episode: React.FC<{ep: Ep}> = ({ep}) => {
  const {fps, durationInFrames} = useVideoConfig();
  const frame = useCurrentFrame();
  const duck = React.useMemo(() => duckCurve(ep, fps, durationInFrames), [ep, fps, durationInFrames]);
  const shots = ep.shots;
  return (
    <AbsoluteFill style={{background: '#000'}}>
      {shots.map((s, i) => {
        const next = shots[i + 1];
        const tail = next ? TRANS_SEC[next.transition ?? 'cut'] : 0;
        const from = Math.round(s.start * fps);
        const to = Math.round((s.end + tail) * fps);
        // shots use global time; the outgoing shot stays under the incoming one during its transition
        return frame >= from && frame < to ? <ShotLayer key={i} shot={s} ep={ep} /> : null;
      })}
      {(ep.cards ?? []).map((c, i) => <InfoCard key={i} card={c} />)}
      {(ep.stickers ?? []).map((s, i) => <StickerView key={i} s={s} />)}
      {ep.recap && <RecapView recap={ep.recap} />}
      {ep.title && <HookTitle title={ep.title} />}
      <Captions ep={ep} />
      {ep.vo && <Audio src={staticFile(ep.vo)} />}
      {ep.bgm && <Audio src={staticFile(ep.bgm.src)} volume={(f) => duck[Math.min(f, duck.length - 1)]} loop />}
      {sfxEvents(ep).map((e, i) => (
        <Sequence key={`sfx${i}`} from={Math.round(e.t * fps)} layout="none">
          <Audio src={staticFile(ep.sfx![e.key]!)} volume={e.key === 'stamp' ? 0.9 : 0.6} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};

