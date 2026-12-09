import React from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import type {Card, Recap, Sticker, Title} from '../types';
import {C, H, W} from '../camera';

const sp = (frame: number, at: number, fps: number, cfg = {damping: 12, stiffness: 200, mass: 0.6}) =>
  spring({frame: frame - Math.round(at * fps), fps, config: cfg});

// Exit: shrink + fade over 0.2 s.
const outK = (t: number, end: number) => interpolate(t, [end - 0.2, end], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

/* ---------- Hook title: top of frame for the first seconds ---------- */
export const HookTitle: React.FC<{title: Title}> = ({title}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  if (t > title.until + 0.3) return null;
  const words = title.text.split(' ');
  const out = interpolate(t, [title.until, title.until + 0.3], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <div style={{position: 'absolute', top: 150 - out * 260, left: 0, right: 0, display: 'flex', justifyContent: 'center', opacity: 1 - out}}>
      <div style={{background: 'rgba(10,16,34,0.62)', borderRadius: 30, padding: '16px 36px 22px', maxWidth: 900, textAlign: 'center'}}>
        {words.map((w, i) => {
          const p = sp(frame, 0.05 + i * 0.09, fps, {damping: 10, stiffness: 220, mass: 0.5});
          const hl = title.highlight.includes(w);
          return (
            <span key={i} style={{
              display: 'inline-block', margin: '0 0.12em', fontFamily: 'Nunito', fontWeight: 900, fontSize: 104, lineHeight: 1.05,
              color: hl ? C.ben : '#fff', transform: `translateY(${(1 - p) * 40}px) scale(${p})`,
              WebkitTextStroke: '10px #0B1022', paintOrder: 'stroke fill',
            }}>{w}</span>
          );
        })}
      </div>
    </div>
  );
};

/* ---------- Info card: slides up into the top half, items reveal on cue ---------- */
export const InfoCard: React.FC<{card: Card}> = ({card}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  if (t < card.start || t > card.end) return null;
  const inn = sp(frame, card.start, fps, {damping: 14, stiffness: 160, mass: 0.7});
  const o = outK(t, card.end);
  return (
    <div style={{
      position: 'absolute', left: (W - 900) / 2, top: 170, width: 900,
      transform: `translateY(${(1 - inn) * 1100}px) rotate(${(1 - inn) * -4}deg) scale(${0.85 + 0.15 * o})`, opacity: o,
      background: C.cream, borderRadius: 40, overflow: 'hidden',
      boxShadow: '0 30px 60px rgba(0,0,0,0.35), 0 0 0 6px rgba(255,255,255,0.55)',
    }}>
      <div style={{background: C.navy, padding: '22px 34px', display: 'flex', alignItems: 'center', gap: 18}}>
        <div style={{width: 22, height: 22, borderRadius: 11, background: C.orange}} />
        <div style={{fontFamily: 'Nunito', fontWeight: 900, fontSize: 52, color: '#fff'}}>{card.title}</div>
      </div>
      <div style={{padding: '20px 30px 30px'}}>
        {card.items.map((it, i) => {
          const p = sp(frame, it.at, fps, {damping: 13, stiffness: 240, mass: 0.5});
          const m = it.mark ? sp(frame, it.markAt ?? it.at + 0.35, fps, {damping: 9, stiffness: 260, mass: 0.5}) : 0;
          const hlW = it.mark === 'highlight' ? interpolate(t, [it.markAt ?? it.at + 0.2, (it.markAt ?? it.at + 0.2) + 0.35], [0, 100], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}) : 0;
          return (
            <div key={i} style={{
              display: 'flex', alignItems: 'center', gap: 22, padding: '14px 12px', position: 'relative',
              opacity: Math.min(1, p * 1.5), transform: `translateX(${(1 - p) * -60}px)`,
            }}>
              <div style={{position: 'absolute', left: 90, top: 18, bottom: 18, width: `${hlW * 0.8}%`, background: '#FFE066', borderRadius: 10}} />
              <div style={{
                width: 64, height: 64, borderRadius: 32, background: C.orange, color: '#fff', flexShrink: 0,
                fontFamily: 'Anton', fontSize: 40, display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1,
              }}>{i + 1}</div>
              <div style={{fontFamily: 'Nunito', fontWeight: 800, fontSize: 52, color: C.navy, zIndex: 1, flex: 1}}>{it.text}</div>
              {it.mark === 'check' || it.mark === 'cross' ? (
                <div style={{
                  width: 66, height: 66, borderRadius: 33, background: it.mark === 'check' ? C.good : C.bad, color: '#fff',
                  fontFamily: 'Nunito', fontWeight: 900, fontSize: 44, display: 'flex', alignItems: 'center', justifyContent: 'center',
                  transform: `scale(${m})`, zIndex: 1,
                }}>{it.mark === 'check' ? '✓' : '✕'}</div>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ---------- Stickers: tags, warnings, stamps, number badges ---------- */
export const StickerView: React.FC<{s: Sticker}> = ({s}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  if (t < s.at || t > s.end) return null;
  const stamp = s.style.startsWith('stamp');
  const p = sp(frame, s.at, fps, stamp ? {damping: 15, stiffness: 420, mass: 0.6} : {damping: 9, stiffness: 230, mass: 0.5});
  const o = outK(t, s.end);
  const rot = s.rot ?? 0;
  const scale = stamp ? 2.2 - 1.2 * p : p;
  const base: React.CSSProperties = {
    position: 'absolute', left: s.x * W, top: s.y * H,
    transform: `translate(-50%, -50%) rotate(${rot + (1 - p) * (stamp ? 0 : -14)}deg) scale(${scale * (0.7 + 0.3 * o)})`,
    opacity: (stamp ? Math.min(1, p * 2) : 1) * o, fontFamily: 'Nunito', fontWeight: 900, whiteSpace: 'nowrap',
  };
  if (s.style === 'tag') {
    return (
      <div style={{...base, background: '#fff', color: '#111', fontSize: 50, padding: '12px 30px', borderRadius: 26,
        boxShadow: '0 10px 24px rgba(0,0,0,0.3)', display: 'flex', alignItems: 'center', gap: 14}}>
        <span style={{width: 26, height: 26, borderRadius: 13, background: s.dot ?? C.orange, display: 'inline-block'}} />{s.text}
      </div>
    );
  }
  if (s.style === 'warn') {
    return (
      <div style={{...base, background: '#FFD23F', color: C.navy, fontSize: 52, padding: '12px 30px', borderRadius: 22,
        border: `6px solid ${C.navy}`, boxShadow: '0 10px 24px rgba(0,0,0,0.3)'}}>⚠ {s.text}</div>
    );
  }
  if (stamp) {
    const col = s.style === 'stamp-good' ? C.good : C.bad;
    return (
      <div style={{...base, color: col, fontSize: 78, padding: '6px 30px', border: `10px solid ${col}`, borderRadius: 22,
        background: 'rgba(255,255,255,0.9)', letterSpacing: 2, boxShadow: '0 12px 30px rgba(0,0,0,0.3)'}}>{s.text}</div>
    );
  }
  // badge / number
  return (
    <div style={{...base, width: 130, height: 130, borderRadius: 65, background: C.orange, color: '#fff', border: '8px solid #fff',
      fontFamily: 'Anton', fontSize: 74, display: 'flex', alignItems: 'center', justifyContent: 'center',
      boxShadow: '0 12px 30px rgba(0,0,0,0.3)'}}>{s.text}</div>
  );
};

/* ---------- Recap: stacked summary lines typed in, top-left ---------- */
export const RecapView: React.FC<{recap: Recap}> = ({recap}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  if (t < recap.start) return null;
  return (
    <div style={{position: 'absolute', left: 60, top: 140, display: 'flex', flexDirection: 'column', gap: 14}}>
      {recap.items.map((it, i) => {
        if (t < it.at) return null;
        const n = Math.floor((t - it.at) * 38);
        const p = sp(frame, it.at, fps);
        const done = n >= it.text.length;
        return (
          <div key={i} style={{display: 'flex', alignItems: 'center', gap: 16, opacity: Math.min(1, p * 2)}}>
            <div style={{background: 'rgba(10,16,34,0.62)', borderRadius: 16, padding: '8px 20px',
              fontFamily: 'Nunito', fontWeight: 900, fontSize: 46, color: '#fff'}}>
              {it.text.slice(0, n)}
            </div>
            <div style={{width: 58, height: 58, borderRadius: 29, background: C.good, color: '#fff', fontFamily: 'Nunito', fontWeight: 900,
              fontSize: 36, display: 'flex', alignItems: 'center', justifyContent: 'center',
              transform: `scale(${done ? sp(frame, it.at + it.text.length / 38, fps, {damping: 9, stiffness: 260, mass: 0.5}) : 0})`}}>✓</div>
          </div>
        );
      })}
    </div>
  );
};
