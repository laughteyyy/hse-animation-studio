#!/usr/bin/env python3
"""Clean character sprites in place (originals stay in git history).

    python3 tools/clean_sprites.py                 # all sprites
    python3 tools/clean_sprites.py ben_hips robi_wave
    python3 tools/clean_sprites.py --qc out.jpg    # also write a QC sheet on magenta

1. Holes: enclosed pure-white background left between arms and body / between legs
   (the border flood fill cannot reach them) becomes transparent.
2. Fringe: the 1-2 px rim that was blended with the white background gets the colour
   of the pixels just inside it, and the alpha edge is choked by about 1 px and anti-aliased.
3. Lip-sync pairs: the _open sprite is rebuilt as the _closed sprite plus only the mouth
   area of the original _open sprite (feathered), so eyes, glasses, helmet and hands never
   jump when the mouth flaps.
"""
import glob, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets", "character")


def load(p):
    return np.asarray(Image.open(p).convert("RGBA")).astype(np.float32)


def save(a, p):
    Image.fromarray(np.clip(a, 0, 255).round().astype(np.uint8)).save(p, optimize=True)


def remove_holes(a):
    rgb, al = a[..., :3], a[..., 3]
    mn, mx = rgb.min(2), rgb.max(2)
    seed = (mn >= 247) & (mx - mn <= 6) & (al > 0)          # untouched studio white
    lab, n = ndi.label(seed)
    if n == 0:
        return a, 0
    sizes = ndi.sum(seed, lab, range(1, n + 1))
    keep = np.zeros(n + 1, bool)
    for i, s in enumerate(sizes, 1):
        if s < 40:
            continue
        ys, xs = np.where(lab == i)
        # real white details (helmet highlights) are shaded; background is flat
        if rgb[ys, xs].std() > 3.5:
            continue
        keep[i] = True
    hole = keep[lab]
    if not hole.any():
        return a, 0
    # grow into the anti-aliased transition around the hole
    soft = (mn >= 225) & (mx - mn <= 14)
    grown = hole.copy()
    for _ in range(3):
        grown = grown | (ndi.binary_dilation(grown) & soft)
    a = a.copy()
    a[..., 3][grown] = 0
    return a, int(grown.sum())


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
    lum = lambda c: c[..., 0] * 0.3 + c[..., 1] * 0.59 + c[..., 2] * 0.11
    light = ring & (lum(a[..., :3]) > lum(inner) + 18)
    a[..., :3][light] = inner[light]
    # choke ~1 px with a soft ramp so the edge is anti-aliased, not stair-stepped
    ramp = np.clip((d - 0.6) / 1.6, 0, 1)
    a[..., 3] = np.where(solid, np.minimum(al, ramp * 255), al * 0.5)
    return a


def mouth_patch(closed, opened):
    """closed + mouth area of opened. Returns (new_open, mask) or (opened, None) if unsure."""
    if closed.shape != opened.shape:
        return opened, None
    diff = np.abs(closed[..., :3] - opened[..., :3]).sum(2)
    strong = ndi.binary_opening(diff > 160, iterations=2)
    h = closed.shape[0]
    strong[int(h * 0.32):] = False                         # face is in the top third
    lab, n = ndi.label(strong)
    if n == 0:
        return opened, None
    sizes = ndi.sum(strong, lab, range(1, n + 1))
    i = int(np.argmax(sizes)) + 1
    if sizes[i - 1] < 120:
        return opened, None
    blob = lab == i
    ys, xs = np.where(blob)
    cy, cx = ys.mean(), xs.mean()
    ry = (ys.max() - ys.min()) / 2 + 16
    rx = (xs.max() - xs.min()) / 2 + 18
    yy, xx = np.mgrid[0:h, 0:closed.shape[1]]
    ell = ((yy - cy) / ry) ** 2 + ((xx - cx) / rx) ** 2
    mask = np.clip((1.25 - ell) / 0.5, 0, 1)                 # feathered ellipse
    mask = ndi.gaussian_filter(mask, 2)[..., None]
    out = closed.copy()
    out[..., :3] = closed[..., :3] * (1 - mask) + opened[..., :3] * mask
    out[..., 3] = np.maximum(closed[..., 3], opened[..., 3] * mask[..., 0])
    return out, (int(cx), int(cy), int(rx), int(ry))


def main():
    args = [x for x in sys.argv[1:] if not x.startswith("--")]
    qc = sys.argv[sys.argv.index("--qc") + 1] if "--qc" in sys.argv else None
    if qc in args:
        args.remove(qc)
    stems = sorted({os.path.basename(p)[:-4].rsplit("_", 1)[0] for p in glob.glob(f"{ROOT}/*/*.png")})
    if args:
        stems = [s for s in stems if s in args]
    sheet = []
    for stem in stems:
        who = stem.split("_")[0]
        files = sorted(glob.glob(f"{ROOT}/{who}/{stem}_*.png"))
        cleaned = {}
        for f in files:
            a, n = remove_holes(load(f))
            cleaned[f] = defringe(a)
            if n:
                print(f"{os.path.basename(f)}: removed {n} px of trapped background")
        c, o = f"{ROOT}/{who}/{stem}_closed.png", f"{ROOT}/{who}/{stem}_open.png"
        if who == "ben" and c in cleaned and o in cleaned:
            cleaned[o], box = mouth_patch(cleaned[c], cleaned[o])
            print(f"{stem}: mouth patch {box}" if box else f"{stem}: mouth patch SKIPPED (kept original open)")
        for f, a in cleaned.items():
            save(a, f)
            sheet.append(a)
    if qc and sheet:
        tiles = []
        for a in sheet:
            im = Image.new("RGBA", (a.shape[1], a.shape[0]), (255, 0, 255, 255))
            im.alpha_composite(Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)))
            im = im.convert("RGB")
            im.thumbnail((300, 560))
            tiles.append(im)
        cols = 10
        rows = (len(tiles) + cols - 1) // cols
        S = Image.new("RGB", (cols * 300, rows * 560), (255, 0, 255))
        for k, t in enumerate(tiles):
            S.paste(t, ((k % cols) * 300, (k // cols) * 560))
        S.save(qc, quality=85)


if __name__ == "__main__":
    main()
