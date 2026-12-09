// 2.5D camera on a single background image: a WebGL shader moves every pixel by its depth
// (tools/depth_maps.py), so a camera drift or dolly gives real parallax: the floor and near
// props slide more than the far wall. Optional depth of field blurs the far part.
import React from 'react';
import {continueRender, delayRender, staticFile, useCurrentFrame} from 'remotion';

export type DepthCam = {
  x: number;      // horizontal camera move, in fractions of the frame width (e.g. 0.03)
  y: number;      // vertical camera move
  dolly: number;  // forward move: near things grow more than far things (e.g. 0.08)
  zoom: number;   // plain lens zoom (1 = none)
  focus: number;  // depth that stays put (0 far .. 1 near), usually where the characters stand
};

const VS = `attribute vec2 p; varying vec2 uv; void main(){ uv = vec2(p.x*0.5+0.5, 0.5-p.y*0.5); gl_Position = vec4(p,0.,1.); }`;
const FS = `precision highp float;
varying vec2 uv; uniform sampler2D img; uniform sampler2D dep;
uniform vec2 shift; uniform float dolly; uniform float zoom; uniform float focus; uniform float blurFar;
vec2 warp(vec2 base, float d){ return 0.5 + (base - 0.5) / (1.0 + dolly * d) - shift * (d - focus); }
void main(){
  vec2 base = 0.5 + (uv - 0.5) / zoom;
  vec2 q = base;
  // fixed-point iterations: find the source pixel whose warped position lands here
  for (int i = 0; i < 10; i++) { float d = texture2D(dep, q).r; q += (base - warp(q, d)) * 0.8; }
  float d = texture2D(dep, q).r;
  vec4 c = texture2D(img, q);
  if (blurFar > 0.0) {
    float b = blurFar * smoothstep(0.55, 0.0, d) / 1080.0;
    vec4 acc = c;
    acc += texture2D(img, q + vec2( b, 0.)); acc += texture2D(img, q + vec2(-b, 0.));
    acc += texture2D(img, q + vec2(0.,  b)); acc += texture2D(img, q + vec2(0., -b));
    acc += texture2D(img, q + vec2( b, b) * .7); acc += texture2D(img, q + vec2(-b, -b) * .7);
    acc += texture2D(img, q + vec2( b, -b) * .7); acc += texture2D(img, q + vec2(-b, b) * .7);
    c = acc / 9.0;
  }
  gl_FragColor = vec4(c.rgb, 1.0);
}`;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => res(i); i.onerror = rej; i.src = src; });
}

export const DepthBackground: React.FC<{name: string; cam: DepthCam; blurFar?: number; width?: number; height?: number}> = ({
  name, cam, blurFar = 0, width = 1080, height = 1920,
}) => {
  const ref = React.useRef<HTMLCanvasElement>(null);
  const state = React.useRef<{gl: WebGLRenderingContext; prog: WebGLProgram} | null>(null);
  const [ready, setReady] = React.useState(false);
  const [loadHandle] = React.useState(() => delayRender(`depth bg ${name}`));
  const frame = useCurrentFrame();

  React.useEffect(() => {
    let alive = true;
    Promise.all([loadImage(staticFile(`assets/backgrounds/${name}.jpg`)), loadImage(staticFile(`assets/backgrounds/depth/${name}.png`))]).then(([img, dep]) => {
      if (!alive || !ref.current) return;
      const gl = ref.current.getContext('webgl', {preserveDrawingBuffer: true, antialias: false})!;
      const sh = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader'); return s; };
      const prog = gl.createProgram()!;
      gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog); gl.useProgram(prog);
      const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      const tex = (unit: number, im: HTMLImageElement, uname: string) => {
        const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
        gl.uniform1i(gl.getUniformLocation(prog, uname), unit);
      };
      tex(0, img, 'img'); tex(1, dep, 'dep');
      state.current = {gl, prog};
      setReady(true);
      continueRender(loadHandle);
    }).catch((e) => { console.error(e); continueRender(loadHandle); });
    return () => { alive = false; };
  }, [name, loadHandle]);

  React.useLayoutEffect(() => {
    const s = state.current;
    if (!s) return;
    const {gl, prog} = s;
    gl.viewport(0, 0, width, height);
    gl.uniform2f(gl.getUniformLocation(prog, 'shift'), cam.x, cam.y);
    gl.uniform1f(gl.getUniformLocation(prog, 'dolly'), cam.dolly);
    gl.uniform1f(gl.getUniformLocation(prog, 'zoom'), cam.zoom);
    gl.uniform1f(gl.getUniformLocation(prog, 'focus'), cam.focus);
    gl.uniform1f(gl.getUniformLocation(prog, 'blurFar'), blurFar);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }, [frame, ready, cam.x, cam.y, cam.dolly, cam.zoom, cam.focus, blurFar, width, height]);

  return <canvas ref={ref} width={width} height={height} style={{position: 'absolute', left: 0, top: 0, width, height}} />;
};
