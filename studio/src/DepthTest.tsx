import React from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {DepthBackground} from './components/DepthBackground';

// 3 shots, each a different 2.5D move: dolly in, lateral drift, crane down
export const DepthTest: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = f / fps;
  const e = (a: number, b: number) => interpolate(t, [a, b], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.bezier(0.33, 0, 0.2, 1)});
  if (t < 2) {
    const k = e(0, 2);
    return <AbsoluteFill><DepthBackground name="bg_produksi" cam={{x: 0, y: 0, dolly: -0.02 + 0.16 * k, zoom: 1.05, focus: 0.6}} blurFar={1.5} /></AbsoluteFill>;
  }
  if (t < 4) {
    const k = e(2, 4);
    return <AbsoluteFill><DepthBackground name="bg_gudang" cam={{x: -0.05 + 0.1 * k, y: 0, dolly: 0.04, zoom: 1.08, focus: 0.55}} blurFar={1.5} /></AbsoluteFill>;
  }
  const k = e(4, 6);
  return <AbsoluteFill><DepthBackground name="bg_halaman_sore" cam={{x: 0.01, y: 0.05 - 0.09 * k, dolly: 0.03 + 0.05 * k, zoom: 1.06, focus: 0.5}} /></AbsoluteFill>;
};
