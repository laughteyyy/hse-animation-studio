// Stop-motion look: the whole scene is shot "on twos" (a new picture every `step` frames, 12 per
// second at 24 fps), and every picture gets the tiny random offset, tilt and exposure change of a
// hand-animated set. Everything inside (characters, camera, overlays placed inside) is stepped.
import React from 'react';
import {AbsoluteFill, Freeze, useCurrentFrame} from 'remotion';

const rnd = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

export const StopMotion: React.FC<{step?: number; boil?: number; children: React.ReactNode}> = ({step = 2, boil = 1, children}) => {
  const f = useCurrentFrame();
  const held = Math.floor(f / step) * step;
  const k = Math.floor(f / step);
  const dx = (rnd(k) - 0.5) * 3 * boil, dy = (rnd(k + 17) - 0.5) * 3 * boil;
  const rot = (rnd(k + 33) - 0.5) * 0.12 * boil;
  const exp = 1 + (rnd(k + 51) - 0.5) * 0.025 * boil;   // slight light flicker between shots
  return (
    <AbsoluteFill style={{transform: `translate(${dx}px, ${dy}px) rotate(${rot}deg) scale(1.006)`, filter: `brightness(${exp})`}}>
      <Freeze frame={held}>{children}</Freeze>
    </AbsoluteFill>
  );
};
