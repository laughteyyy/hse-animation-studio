// Plays the character's motion clips (tools/clip_assets.py) as one continuous performance:
// each item starts at a time, loops if the clip is a loop, and cross-fades from the previous one.
// The clip's anchor (Ben's feet / R.O.B.I.'s body centre) is pinned to a stage point.
import React from 'react';
import {Freeze, Loop, OffthreadVideo, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {useJson} from '../rig/Puppet';
import {JetFlame} from './JetFlame';

export type ClipInfo = {
  file: string; poster: string; who: string; fps: number; frames: number; dur: number;
  size: [number, number]; anchor: [number, number]; loop: boolean; tags: string[]; fig_h?: number; jet?: [number, number, number][];
};
export type ClipItem = {t: number; clip: string; flip?: boolean; speed?: number};

const XF = 0.14; // cross-fade seconds between items

export const ClipActor: React.FC<{
  track: ClipItem[]; x: number; y: number; height: number;   // stage anchor point (px) and figure height (px)
  heightRef?: number;                                         // source pixels that 'height' maps to (default: first clip height)
}> = ({track, x, y, height, heightRef}) => {
  const lib = useJson<Record<string, ClipInfo>>('clips/clips.json');
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  if (!lib) return null;
  // every clip is scaled so the standing figure has the same height (clips come from different videos)
  const scaleOf = (c: ClipInfo) => height / (heightRef ?? c.fig_h ?? c.size[1]);
  const t = frame / fps;
  return (
    <>
      {track.map((it, i) => {
        const info = lib[it.clip];
        if (!info) return null;
        const start = Math.round(it.t * fps);
        const nextT = track[i + 1]?.t;
        // a one-shot clip holds its last picture until the next item (or the end of the film)
        const endT = nextT !== undefined ? nextT + XF : durationInFrames / fps;
        const len = Math.max(1, Math.round(endT * fps) - start);
        // the incoming clip is fully opaque underneath; the outgoing one fades out on top of it
        // (two half-transparent bodies would look ghostly)
        const fout = nextT !== undefined ? Math.min(1, Math.max(0, (nextT + XF - t) / XF)) : 1;
        const op = Math.max(0, fout);
        const clipFrames = Math.round(info.dur * fps);
        const s = scaleOf(info);
        const video = (
          <OffthreadVideo src={staticFile(info.file)} transparent muted playbackRate={it.speed ?? 1}
            style={{width: info.size[0], height: info.size[1]}} />
        );
        return (
          <Sequence key={i} from={start} durationInFrames={len} layout="none">
            <div style={{
              position: 'absolute', left: x, top: y, width: info.size[0], height: info.size[1], opacity: op, zIndex: track.length - i,
              transformOrigin: '0 0',
              transform: `scale(${it.flip ? -s : s}, ${s}) translate(${-info.anchor[0]}px, ${-info.anchor[1]}px)`,
            }}>
              {info.loop ? <Loop durationInFrames={clipFrames}>{video}</Loop> : (
                <Freeze frame={clipFrames - 2} active={frame - start >= clipFrames - 2}>{video}</Freeze>
              )}
              {info.jet?.length ? (() => {
                // which source frame is on screen now -> where the nozzle is
                const local = (frame - start) / fps * (it.speed ?? 1);
                let k = Math.floor(local * info.fps);
                k = info.loop ? ((k % info.jet.length) + info.jet.length) % info.jet.length : Math.min(info.jet.length - 1, Math.max(0, k));
                const [jx, jy, jw] = info.jet[k];
                return <JetFlame x={jx} y={jy} w={Math.max(40, Math.min(jw, info.size[0] * 0.2))} t={t} seed={i + 3} />;
              })() : null}
            </div>
          </Sequence>
        );
      })}
    </>
  );
};
