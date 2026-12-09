import React from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import '@fontsource/nunito/800.css';
import {ClipActor} from './clips/ClipActor';

const CLIPS = ['robi_talk', 'robi_listen', 'robi_explain', 'robi_present', 'robi_spin'];
export const JetTest: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <Img src={staticFile('assets/backgrounds/bg_gudang.jpg')} style={{position: 'absolute', width: 1080, height: 1920, filter: 'brightness(0.55) blur(2px)'}} />
      {CLIPS.map((c, i) => {
        const col = i % 2, row = Math.floor(i / 2);
        return (
          <React.Fragment key={c}>
            <ClipActor x={290 + col * 500} y={330 + row * 620} height={210} track={[0, 1, 2, 3].map((k) => ({t: k * 1.5, clip: c}))} />
            <div style={{position: 'absolute', left: 140 + col * 500, top: 600 + row * 620, width: 300, textAlign: 'center',
              color: 'white', fontFamily: 'Nunito', fontWeight: 800, fontSize: 30}}>{c}</div>
          </React.Fragment>
        );
      })}
      <div style={{position: 'absolute', left: 30, top: 30, color: 'rgba(255,255,255,0.7)', fontFamily: 'Nunito', fontWeight: 800, fontSize: 28}}>JET TEST · {(f / fps).toFixed(1)}s</div>
    </AbsoluteFill>
  );
};
