import React from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import '@fontsource/nunito/800.css';
import '@fontsource/nunito/900.css';
import {ClipActor} from './clips/ClipActor';
import {DepthBackground} from './components/DepthBackground';

// Test: AI-video motion clips as assets, on the 2.5D background.
export const ClipTest: React.FC = () => {
  const f = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const t = f / fps;
  const k = interpolate(f, [0, durationInFrames], [0, 1], {easing: Easing.bezier(0.33, 0, 0.2, 1)});
  return (
    <AbsoluteFill style={{background: '#000', overflow: 'hidden'}}>
      <DepthBackground name="bg_produksi" cam={{x: -0.02 + 0.04 * k, y: 0, dolly: 0.02 + 0.06 * k, zoom: 1.06, focus: 0.62}} blurFar={1.2} />
      {/* contact shadows */}
      <div style={{position: 'absolute', left: 140, top: 1670, width: 380, height: 60, borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(20,14,8,0.5), rgba(20,14,8,0))'}} />
      <div style={{position: 'absolute', left: 640, top: 1180, width: 300, height: 60, borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(70,230,255,0.3), rgba(70,230,255,0))'}} />
      <ClipActor x={330} y={1700} height={980} track={[
        {t: 0, clip: 'ben_idle'}, {t: 0.8, clip: 'ben_wave'}, {t: 3.8, clip: 'ben_idle'}, {t: 5.2, clip: 'ben_salute'}, {t: 7.9, clip: 'ben_idle'},
      ]} />
      <ClipActor x={790} y={960} height={430} track={[
        {t: 0, clip: 'robi_talk'}, {t: 4.6, clip: 'robi_spin'}, {t: 7.6, clip: 'robi_talk'},
      ]} />
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.3) 100%)'}} />
      <div style={{position: 'absolute', left: 30, top: 30, color: 'rgba(255,255,255,0.6)', fontFamily: 'Nunito', fontWeight: 800, fontSize: 28}}>CLIP TEST · {t.toFixed(1)}s</div>
    </AbsoluteFill>
  );
};
