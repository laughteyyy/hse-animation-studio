import React from 'react';
import {AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import '@fontsource/nunito/800.css';
import {ClipActor} from './clips/ClipActor';
import {DepthBackground} from './components/DepthBackground';
import {StopMotion} from './components/StopMotion';

const Scene: React.FC<{bg: string}> = ({bg}) => {
  const f = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const k = interpolate(f, [0, durationInFrames], [0, 1], {easing: Easing.bezier(0.33, 0, 0.2, 1)});
  return (
    <AbsoluteFill style={{overflow: 'hidden'}}>
      <DepthBackground name={bg} cam={{x: -0.015 + 0.03 * k, y: 0, dolly: 0.02 + 0.05 * k, zoom: 1.06, focus: 0.62}} blurFar={1} />
      <div style={{position: 'absolute', left: 140, top: 1680, width: 380, height: 60, borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(20,14,8,0.5), rgba(20,14,8,0))'}} />
      <ClipActor x={330} y={1710} height={940} track={[
        {t: 0, clip: 'ben_talk_hype'}, {t: 3.6, clip: 'ben_listen'}, {t: 7.2, clip: 'ben_point'},
      ]} />
      <ClipActor x={790} y={980} height={180} track={[
        {t: 0, clip: 'robi_listen'}, {t: 3.6, clip: 'robi_explain'}, {t: 7.2, clip: 'robi_talk'},
      ]} />
      <Img src={staticFile('assets/props/cones.png')} style={{position: 'absolute', left: 760, top: 1560, width: 300, filter: 'blur(1.5px)'}} />
    </AbsoluteFill>
  );
};

// left half: smooth; right half: stop-motion on twos. Same scene, side by side for comparison.
export const StopTest: React.FC = () => (
  <AbsoluteFill style={{background: '#000'}}>
    <StopMotion step={2}><Scene bg="bg_workshop" /></StopMotion>
    <div style={{position: 'absolute', left: 30, top: 30, color: 'rgba(255,255,255,0.75)', fontFamily: 'Nunito', fontWeight: 800, fontSize: 30}}>STOP-MOTION TEST · on twos</div>
  </AbsoluteFill>
);
