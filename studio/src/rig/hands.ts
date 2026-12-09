import type {HandImg, HandSwap} from './Puppet';

export type HandKey = {t: number; l?: string; r?: string};

// Hand shape per side at time t, with a 0.1 s cross-fade when the shape changes.
export function handSwaps(keys: HandKey[] | undefined, t: number, lib: Record<string, HandImg> | null, prefix: string, scale: number,
  parts: {l: string; r: string}, flipRight = true): Record<string, HandSwap> {
  const out: Record<string, HandSwap> = {};
  if (!keys?.length || !lib) return out;
  for (const side of ['l', 'r'] as const) {
    let cur: string | undefined, prev: string | undefined, since = 1e9;
    for (const k of keys) {
      if (k.t > t) break;
      const v = k[side];
      if (v === undefined) continue;
      if (v !== cur) { prev = cur; cur = v; since = t - k.t; }
    }
    if (!cur || cur === 'base') continue;
    const img = lib[`${prefix}${cur}`];
    if (!img) continue;
    const flip = side === 'r' ? flipRight : !flipRight;
    const f = Math.min(1, since / 0.1);
    const sw: HandSwap = [];
    const pimg = prev && prev !== 'base' ? lib[`${prefix}${prev}`] : undefined;
    if (pimg && f < 1) sw.push({img: pimg, scale, flip, opacity: 1 - f});
    sw.push({img, scale: scale * (0.92 + 0.08 * Math.min(1, since / 0.12)), flip, opacity: f});
    out[side === 'l' ? parts.l : parts.r] = sw;
  }
  return out;
}
