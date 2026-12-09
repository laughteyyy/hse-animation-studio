import React from 'react';
import {spring, useCurrentFrame, useVideoConfig} from 'remotion';
import type {Episode, Line, Word} from '../types';
import {C, H} from '../camera';

type Chunk = {words: Word[]; from: number; to: number; speaker: Line['speaker']};

// 1-3 words per chunk, short enough to read in one glance; break after punctuation.
export function chunkLines(lines: Line[]): Chunk[] {
  const out: Chunk[] = [];
  lines.forEach((l, li) => {
    const groups: Word[][] = [];
    let cur: Word[] = [];
    for (const w of l.words) {
      const len = [...cur, w].map((x) => x.w).join(' ').length;
      if (cur.length && (cur.length >= 3 || len > 17)) { groups.push(cur); cur = []; }
      cur.push(w);
      if (/[,.!?…:]$/.test(w.w)) { groups.push(cur); cur = []; }
    }
    if (cur.length) groups.push(cur);
    const nextLine = lines[li + 1]?.start ?? Infinity;
    groups.forEach((g, gi) => {
      const from = g[0].s;
      const to = gi < groups.length - 1 ? groups[gi + 1][0].s : Math.min(l.end + 0.3, nextLine);
      out.push({words: g, from, to, speaker: l.speaker});
    });
  });
  return out;
}

export const Captions: React.FC<{ep: Episode; y?: number}> = ({ep, y = 0.655}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const chunks = React.useMemo(() => chunkLines(ep.lines), [ep.lines]);
  const ch = chunks.find((c) => t >= c.from && t < c.to);
  if (!ch) return null;

  const pop = spring({frame: frame - Math.round(ch.from * fps), fps, config: {damping: 13, stiffness: 260, mass: 0.5}});
  const hl = ch.speaker === 'ben' ? C.ben : C.robi;

  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: y * H, display: 'flex', justifyContent: 'center'}}>
      <div style={{
        transform: `translateY(${(1 - pop) * 26}px) scale(${0.9 + 0.1 * pop})`, opacity: Math.min(1, pop * 1.6),
        background: 'rgba(10,16,34,0.58)', borderRadius: 28, padding: '10px 30px 16px',
        maxWidth: 880, textAlign: 'center',
        fontFamily: 'Nunito', fontWeight: 900, fontSize: 82, lineHeight: 1.08, letterSpacing: -0.5,
      }}>
        {ch.words.map((w, i) => {
          const next = ch.words[i + 1]?.s ?? ch.to;
          const active = t >= w.s && t < next;
          const said = t >= w.s;
          return (
            <span key={i} style={{
              display: 'inline-block', margin: '0 0.14em',
              color: active ? hl : said ? '#FFFFFF' : 'rgba(255,255,255,0.92)',
              transform: `scale(${active ? 1.07 : 1})`,
              WebkitTextStroke: '9px #0B1022', paintOrder: 'stroke fill',
              textShadow: '0 6px 0 rgba(0,0,0,0.35)',
            }}>{w.w}</span>
          );
        })}
      </div>
    </div>
  );
};
