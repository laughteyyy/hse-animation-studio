// Cut-out puppet renderer: forward kinematics over the parts made by tools/rig_build.py.
// Every part is drawn flat (sorted by z) with its world matrix, so draw order is free
// (arms behind the vest, head behind the collar) while the bones stay hierarchical.
import React from 'react';
import {Img, continueRender, delayRender, staticFile} from 'remotion';

export type Part = {
  parent: string | null; joint: [number, number]; tip: [number, number]; z: number;
  box: [number, number, number, number]; files: Record<string, string>;
};
export type Rig = {
  name: string; size: [number, number]; parts: Record<string, Part>;
  eyes?: [number, number][]; eye_r?: [number, number]; skin?: [number, number, number];
  screen?: [number, number, number, number]; eye_color?: [number, number, number];
};
// Bone state: rotation in degrees relative to the drawn pose, optional scale and offset.
export type BoneState = {r?: number; sx?: number; sy?: number; dx?: number; dy?: number};
export type PoseState = Record<string, BoneState>;

type M = [number, number, number, number, number, number]; // CSS matrix(a,b,c,d,e,f)
const mul = (p: M, q: M): M => [
  p[0] * q[0] + p[2] * q[1], p[1] * q[0] + p[3] * q[1],
  p[0] * q[2] + p[2] * q[3], p[1] * q[2] + p[3] * q[3],
  p[0] * q[4] + p[2] * q[5] + p[4], p[1] * q[4] + p[3] * q[5] + p[5],
];
const T = (x: number, y: number): M => [1, 0, 0, 1, x, y];
const R = (deg: number): M => { const a = (deg * Math.PI) / 180; return [Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0]; };
const S = (sx: number, sy: number): M => [sx, 0, 0, sy, 0, 0];

export function worldMatrices(rig: Rig, pose: PoseState): Record<string, M> {
  const out: Record<string, M> = {};
  const get = (n: string): M => {
    if (out[n]) return out[n];
    const p = rig.parts[n];
    const st = pose[n] ?? {};
    const [jx, jy] = p.joint;
    let local = mul(T(jx + (st.dx ?? 0), jy + (st.dy ?? 0)), mul(R(st.r ?? 0), mul(S(st.sx ?? 1, st.sy ?? 1), T(-jx, -jy))));
    const m = p.parent ? mul(get(p.parent), local) : local;
    out[n] = m;
    return m;
  };
  Object.keys(rig.parts).forEach(get);
  return out;
}

// Load rig.json once per character (delayRender so frames wait for it).
const cache: Record<string, Rig> = {};
export function useRig(name: string): Rig | null {
  const [rig, setRig] = React.useState<Rig | null>(cache[name] ?? null);
  const [handle] = React.useState(() => (cache[name] ? null : delayRender(`rig ${name}`)));
  React.useEffect(() => {
    if (cache[name]) return;
    fetch(staticFile(`rig/${name}/rig.json`)).then((r) => r.json()).then((j: Rig) => {
      cache[name] = j; setRig(j); if (handle !== null) continueRender(handle);
    });
  }, [name, handle]);
  return rig;
}

export type Overlay = (partName: string) => React.ReactNode;

// Generic JSON loader (hands.json etc.), cached, frames wait for it.
const jcache: Record<string, unknown> = {};
export function useJson<T>(path: string): T | null {
  const [v, setV] = React.useState<T | null>((jcache[path] as T) ?? null);
  const [handle] = React.useState(() => (jcache[path] ? null : delayRender(`json ${path}`)));
  React.useEffect(() => {
    if (jcache[path]) return;
    fetch(staticFile(path)).then((r) => r.json()).then((j: T) => { jcache[path] = j; setV(j); if (handle !== null) continueRender(handle); });
  }, [path, handle]);
  return v;
}

// Swappable hand shapes: an image placed on a bone, wrist at the joint, fingers along the bone.
export type HandImg = {file: string; w: number; h: number; anchor: [number, number]; fwd: number; len: number};
export type HandSwap = {img: HandImg; scale: number; flip: boolean; opacity?: number}[];

function boneAngle(p: Part) { return (Math.atan2(p.tip[1] - p.joint[1], p.tip[0] - p.joint[0]) * 180) / Math.PI; }

function HandLayer({part, swaps}: {part: Part; swaps: HandSwap}) {
  return (
    <>
      {swaps.map((sw, i) => {
        const fwd = sw.flip ? 180 - sw.img.fwd : sw.img.fwd;
        const rot = boneAngle(part) - fwd;
        return (
          <Img key={sw.img.file + i} src={staticFile(sw.img.file)} style={{
            position: 'absolute', left: 0, top: 0, transformOrigin: '0 0', opacity: sw.opacity ?? 1,
            transform: `translate(${part.joint[0]}px, ${part.joint[1]}px) rotate(${rot}deg) scale(${sw.flip ? -sw.scale : sw.scale}, ${sw.scale}) translate(${-sw.img.anchor[0]}px, ${-sw.img.anchor[1]}px)`,
          }} />
        );
      })}
    </>
  );
}

export const Puppet: React.FC<{
  rig: Rig; pose: PoseState;
  variant?: Record<string, {file: string; amount: number}>;   // e.g. head -> mouth_open, 0..1
  overlay?: Overlay;                                          // drawn inside a part's space (eyelids, screen face)
  hands?: Record<string, HandSwap>;                           // part -> replacement hand images
}> = ({rig, pose, variant, overlay, hands}) => {
  const mats = worldMatrices(rig, pose);
  const names = Object.keys(rig.parts).sort((a, b) => rig.parts[a].z - rig.parts[b].z);
  return (
    <div style={{position: 'relative', width: rig.size[0], height: rig.size[1]}}>
      {names.map((n) => {
        const p = rig.parts[n];
        const m = mats[n];
        const v = variant?.[n];
        return (
          <div key={n} style={{position: 'absolute', left: 0, top: 0, transformOrigin: '0 0', transform: `matrix(${m.join(',')})`}}>
            {hands?.[n]?.length ? <HandLayer part={p} swaps={hands[n]} /> : (
              <Img src={staticFile(p.files.base)} style={{position: 'absolute', left: p.box[0], top: p.box[1], display: 'block'}} />
            )}
            {v ? (
              <Img src={staticFile(v.file)} style={{position: 'absolute', left: p.box[0], top: p.box[1], display: 'block', opacity: v.amount}} />
            ) : null}
            {overlay?.(n)}
          </div>
        );
      })}
    </div>
  );
};
