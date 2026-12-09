#!/usr/bin/env python3
"""Clean character sprites in place (originals stay in git history). Run ONCE per new sprite.

    python3 tools/clean_sprites.py                       # all sprites
    python3 tools/clean_sprites.py ben_hips robi_wave    # only these poses
    python3 tools/clean_sprites.py --qc out.jpg          # also write a QC sheet (navy background,
                                                         # removed pixels outlined in red)

1. Stray islands: detached grey/white bits (label or panel-line leftovers) are removed.
   Coloured detached parts (confetti, bulb rays, alert lines) are kept.
2. Background white: leftover studio white between fingers, between arm and body,
   between legs, around the jet glow, and on the outer rim. A white patch is only treated
   as background when its surroundings are not light, so the white helmet, the reflective
   stripes and R.O.B.I.'s cream shell are never punched; Ben's eyes and teeth are protected.
3. Fringe: the 1-2 px rim blended with white takes the colour just inside it, and the alpha
   edge is choked about 1 px with an anti-aliased ramp.
4. Lip-sync pairs: Ben's _open sprite is rebuilt as the _closed sprite plus only the feathered
   mouth area, so his eyes, glasses, helmet and hands never jump while he talks.
"""
import glob, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets", "character")
K8 = np.ones((3, 3), bool)


def load(p):
    return np.asarray(Image.open(p).convert("RGBA")).astype(np.float32)


def save(a, p):
    Image.fromarray(np.clip(a, 0, 255).round().astype(np.uint8)).save(p, optimize=True)


def lum(c):
    return c[..., 0] * 0.3 + c[..., 1] * 0.59 + c[..., 2] * 0.11


def stray_islands(a):
    al = a[..., 3] > 20
    lab, n = ndi.label(al, structure=K8)
    if n < 2:
        return np.zeros(al.shape, bool)
    sizes = ndi.sum(al, lab, range(1, n + 1))
    main = int(np.argmax(sizes)) + 1
    kill = np.zeros(al.shape, bool)
    rgb = a[..., :3]
    chroma = rgb.max(2) - rgb.min(2)
    for i in range(1, n + 1):
        if i == main:
            continue
        m = lab == i
        if chroma[m].mean() < 22 and lum(rgb)[m].mean() > 140:   # grey/white: a label or line, not confetti
            kill |= m
    return kill


def helmet_zone(a, brim_y=None):
    """Ben's white hard hat: the light parts that reach the top of the sprite (the hat is
    always the highest thing on Ben), joined, hole-filled and widened 10 px."""
    rgb, al = a[..., :3], a[..., 3]
    mn, mx = rgb.min(2), rgb.max(2)
    H = a.shape[0]
    brim = int(brim_y if brim_y is not None else 0.2 * H)   # the hat never reaches below the eyebrows
    loose = (mn >= 165) & (mx - mn <= 35) & (al > 0)
    loose[brim:] = False
    lab, n = ndi.label(loose, structure=K8)
    zone = np.zeros(al.shape, bool)
    for i, sl in enumerate(ndi.find_objects(lab), 1):
        if sl[0].start <= 0.06 * H and (lab[sl] == i).sum() > 300:
            zone |= lab == i
    if not zone.any():
        return zone
    zone = ndi.binary_closing(zone, iterations=8)          # bridge the logo and the orange stripes
    zone = ndi.binary_fill_holes(zone)
    zone = ndi.binary_dilation(zone, iterations=10)
    zone[brim + 10:] = False
    return zone


def background_white(a, protect, helmet):
    rgb, al = a[..., :3], a[..., 3]
    mn, mx = rgb.min(2), rgb.max(2)
    white = (mn >= 195) & (mx - mn <= 12) & (al > 0)
    lab, n = ndi.label(white, structure=K8)
    transp = al < 128
    opaque = al >= 128
    L = lum(rgb)
    # glove grey (not R.O.B.I.'s pure-black face screen)
    dark = (rgb.mean(2) >= 32) & (rgb.mean(2) < 85) & ((mx - mn) < 35) & opaque
    stripe = (L >= 140) & (L < 215) & ((mx - mn) < 20) & opaque          # reflective tape
    glow = ((mx - mn) > 70) & (al > 0)
    blue = (rgb[..., 2] > rgb[..., 0] + 30) & opaque           # HSE logo / navy
    kill = np.zeros(white.shape, bool)
    for i, sl in enumerate(ndi.find_objects(lab), 1):
        # work in a padded window for speed
        y0, y1 = max(0, sl[0].start - 4), min(a.shape[0], sl[0].stop + 4)
        x0, x1 = max(0, sl[1].start - 4), min(a.shape[1], sl[1].stop + 4)
        comp = lab[y0:y1, x0:x1] == i
        area = int(comp.sum())
        if area < 3:
            continue
        if protect[y0:y1, x0:x1][comp].mean() > 0.3:
            continue
        ring = ndi.binary_dilation(comp, iterations=3) & ~comp
        ro = ring & opaque[y0:y1, x0:x1] & ~white[y0:y1, x0:x1]
        ring_light = L[y0:y1, x0:x1][ro].mean() if ro.any() else 0
        if ring_light > 205:                 # sits inside something light: stripe, R.O.B.I. shell
            continue
        if glow[y0:y1, x0:x1][ring].mean() > 0.25:   # core of the jet / bulb glow
            continue
        tT = transp[y0:y1, x0:x1][ring].mean()
        dk = dark[y0:y1, x0:x1][ring].mean()
        if ro.any() and stripe[y0:y1, x0:x1][ro].mean() > 0.35:   # highlight on the reflective tape
            continue
        if helmet[y0:y1, x0:x1][comp].mean() > 0.3:
            # on the hard hat only a gap between glove fingers may go (salute pose)
            if area < 600 and dk > 0.35 and blue[y0:y1, x0:x1][ring].mean() < 0.15:
                kill[y0:y1, x0:x1] |= comp
            continue
        flat = rgb[y0:y1, x0:x1][comp].min(1).mean() >= 240
        if (tT > 0.02 and area < 3000) or (flat and area >= 20) or (area < 600 and dk > 0.35):
            kill[y0:y1, x0:x1] |= comp
    # take the anti-aliased transition around each removed patch too
    soft = (mn >= 205) & (mx - mn <= 16) & (al > 0) & ~protect & ~helmet
    for _ in range(2):
        kill |= ndi.binary_dilation(kill) & soft
    return kill


def defringe(a):
    a = a.copy()
    al = a[..., 3]
    solid = al > 127
    d = ndi.distance_transform_edt(solid)
    interior = d > 3
    if not interior.any():
        return a
    _, (iy, ix) = ndi.distance_transform_edt(~interior, return_indices=True)
    ring = (al > 0) & ~interior
    inner = a[iy, ix, :3]
    light = ring & (lum(a[..., :3]) > lum(inner) + 18)
    a[..., :3][light] = inner[light]
    ramp = np.clip((d - 0.6) / 1.6, 0, 1)
    a[..., 3] = np.where(solid, np.minimum(al, ramp * 255), al * 0.5)
    return a


def mouth_box(closed, opened):
    """The open mouth is a dark cavity (and teeth) that the closed mouth does not have:
    pick the changed blob where the open sprite got much darker."""
    if closed.shape != opened.shape:
        return None
    lc, lo = lum(closed[..., :3]), lum(opened[..., :3])
    cavity = ndi.binary_opening((lc - lo) > 55, iterations=1)
    cavity[int(closed.shape[0] * 0.45):] = False
    lab, n = ndi.label(cavity)
    if n == 0:
        return None
    sizes = ndi.sum(cavity, lab, range(1, n + 1))
    i = int(np.argmax(sizes)) + 1
    if sizes[i - 1] < 60:
        return None
    ys, xs = np.where(lab == i)
    cy, cx = ys.mean(), xs.mean()
    # grow to the whole changed mouth area (lips, teeth, jaw) around the cavity
    diff = np.abs(closed[..., :3] - opened[..., :3]).sum(2) > 60
    yy, xx = np.mgrid[0:closed.shape[0], 0:closed.shape[1]]
    near = diff & (np.abs(yy - cy) < 45) & (np.abs(xx - cx) < 60)
    ys2, xs2 = np.where(near | (lab == i))
    return cy, cx, (ys2.max() - ys2.min()) / 2 + 12, (xs2.max() - xs2.min()) / 2 + 14

def face_zone(shape, box):
    """Eyes + mouth area of Ben, protected from white removal (eye whites, teeth)."""
    yy, xx = np.mgrid[0:shape[0], 0:shape[1]]
    if box is None:
        return yy < 0
    cy, cx = box[0], box[1]
    return (((xx - cx) / 90) ** 2 + ((yy - (cy - 45)) / 80) ** 2) <= 1


def mouth_patch(closed, opened, box):
    cy, cx, ry, rx = box
    h, w = closed.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w]
    ell = ((yy - cy) / ry) ** 2 + ((xx - cx) / rx) ** 2
    mask = ndi.gaussian_filter(np.clip((1.25 - ell) / 0.5, 0, 1), 2)[..., None]
    out = closed.copy()
    out[..., :3] = closed[..., :3] * (1 - mask) + opened[..., :3] * mask
    out[..., 3] = np.maximum(closed[..., 3], opened[..., 3] * mask[..., 0])
    return out


def main():
    argv = sys.argv[1:]
    qc = None
    if "--qc" in argv:
        k = argv.index("--qc"); qc = argv[k + 1]; argv = argv[:k] + argv[k + 2:]
    stems = sorted({os.path.basename(p)[:-4].rsplit("_", 1)[0] for p in glob.glob(f"{ROOT}/*/*.png")})
    if argv:
        stems = [s for s in stems if s in argv]
    tiles = []
    for stem in stems:
        who = stem.split("_")[0]
        files = sorted(glob.glob(f"{ROOT}/{who}/{stem}_*.png"))
        raw = {f: load(f) for f in files}
        c, o = f"{ROOT}/{who}/{stem}_closed.png", f"{ROOT}/{who}/{stem}_open.png"
        box = mouth_box(raw[c], raw[o]) if (who == "ben" and c in raw and o in raw) else None
        if who == "ben" and box is None:
            # single-image poses or unmatched pairs: protect the whole head band
            first = next(iter(raw.values()))
            protect_all = np.zeros(first.shape[:2], bool); protect_all[:int(first.shape[0] * 0.26)] = True
        cleaned, removed = {}, {}
        for f, a in raw.items():
            prot = face_zone(a.shape[:2], box) if box is not None else (protect_all if who == "ben" else np.zeros(a.shape[:2], bool))
            hz = helmet_zone(a, (box[0] - 75) if box is not None else None) if who == "ben" else np.zeros(a.shape[:2], bool)
            kill = stray_islands(a) | background_white(a, prot, hz)
            b = a.copy(); b[..., 3][kill] = 0
            cleaned[f], removed[f] = defringe(b), kill
            print(f"{os.path.basename(f)}: removed {int(kill.sum())} px")
        if box is not None:
            cleaned[o] = mouth_patch(cleaned[c], cleaned[o], box)
            print(f"{stem}: mouth patch at x={box[1]:.0f} y={box[0]:.0f}")
        elif who == "ben" and o in raw:
            print(f"{stem}: mouth patch SKIPPED (kept original open)")
        for f, a in cleaned.items():
            save(a, f)
            if qc:
                im = Image.new("RGBA", (a.shape[1], a.shape[0]), (20, 30, 60, 255))
                im.alpha_composite(Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)))
                v = np.asarray(im.convert("RGB")).copy()
                k = removed[f]
                v[ndi.binary_dilation(k, iterations=2) & ~k] = [255, 0, 0]
                t = Image.fromarray(v); t.thumbnail((300, 560)); tiles.append(t)
    if qc and tiles:
        cols = 10; rows = (len(tiles) + cols - 1) // cols
        S = Image.new("RGB", (cols * 300, rows * 560), (20, 30, 60))
        for k, t in enumerate(tiles):
            S.paste(t, ((k % cols) * 300, (k // cols) * 560))
        S.save(qc, quality=85)


if __name__ == "__main__":
    main()
