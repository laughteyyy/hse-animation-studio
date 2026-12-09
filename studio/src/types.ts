// Episode timeline: everything the renderer needs. All times are in seconds.
export type Speaker = 'ben' | 'robi';

export type Word = {w: string; s: number; e: number};
export type Line = {speaker: Speaker; start: number; end: number; text?: string; words: Word[]};

// Camera presets (see camera.ts). Every shot moves; there is no static camera.
export type CamPreset =
  | 'push-in' | 'pull-out' | 'drift-left' | 'drift-right' | 'rise'
  | 'focus-ben' | 'focus-robi' | 'focus-ben-push' | 'focus-robi-push';

export type Transition = 'cut' | 'whip-left' | 'whip-right' | 'slide-up' | 'zoom' | 'wipe' | 'fade';

export type CharPlacement = {
  pose: string;                     // file stem without _open/_closed, e.g. "point"
  poses?: [number, string][];       // pose changes inside the shot: [time, pose]
  x: number;                        // horizontal centre, 0..1 of frame width
  y?: number;                       // Ben: feet line; R.O.B.I.: body centre (0..1 of height)
  scale?: number;
  flip?: boolean;
  blinkAt?: number[];               // Ben thumbs: times to show the blink frame
};

export type Shot = {
  start: number; end: number;
  bg: string;                        // file in assets/backgrounds without extension, or "plain"
  cam: CamPreset;
  transition?: Transition;           // how this shot enters
  ben?: CharPlacement;
  robi?: CharPlacement;
  bgBlur?: number;                   // depth of field; defaults by preset
  shake?: number[];                  // impact times
};

export type CardItem = {text: string; at: number; mark?: 'check' | 'cross' | 'highlight'; markAt?: number};
export type Card = {start: number; end: number; title: string; icon?: string; items: CardItem[]};

export type Sticker = {
  at: number; end: number; text: string;
  style: 'tag' | 'warn' | 'stamp-good' | 'stamp-bad' | 'badge' | 'number';
  x: number; y: number; rot?: number; dot?: string;
};

export type Title = {text: string; highlight: string[]; until: number};
export type Recap = {start: number; items: {text: string; at: number}[]};

export type SfxMap = Partial<Record<'pop' | 'whoosh' | 'stamp' | 'tick' | 'ding', string>>;

export type Episode = {
  durationSec: number;
  vo?: string | null;                // single mixed VO file (relative to public/)
  bgm?: {src: string; volume: number; duckDb?: number} | null;
  sfx?: SfxMap;
  mouth?: Partial<Record<Speaker, number[]>>; // per-frame 0/1 from the VO envelope (tools/vo_timeline.py)
  title?: Title;
  lines: Line[];
  shots: Shot[];
  cards?: Card[];
  stickers?: Sticker[];
  recap?: Recap;
};
