#!/usr/bin/env python3
"""Cut a character sprite into cut-out rig parts for studio/ (2D puppet animation).

    python3 tools/rig_build.py ben     # -> studio/public/rig/ben/*.png + rig.json
    python3 tools/rig_build.py robi
    python3 tools/rig_build.py ben --qc out.png   # coloured part map for review

How: every bone is a segment (joint -> tip). Each opaque pixel goes to the nearest bone,
limited by the part's region; each child part also keeps a disc of pixels around its own
joint (overlap) so rotating a joint never opens a gap. Parts are saved as cropped PNGs with
their pivot, parent and draw order; the renderer does the forward kinematics.
"""
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
CHAR = os.path.join(ROOT, "assets", "character")
OUT = os.path.join(ROOT, "studio", "public", "rig")

# ---- rig definitions (pixel coordinates in the base sprite) -------------------------------
# name: (parent, joint, tip, z, overlap_radius, region)  region: None or (x0, y0, x1, y1) box
BEN = {
    "base": "ben/ben_arms_wide_closed.png",
    "variants": {"mouth_open": "ben/ben_arms_wide_open.png"},
    "bones": {
        "torso":   (None,      (402, 600), (402, 262), 50, 0,  None),
        "head":    ("torso",   (402, 262), (402, 10),  40, 26, (290, 0, 515, 262)),
        "uparm_l": ("torso",   (292, 300), (205, 425), 30, 26, (0, 250, 300, 480)),
        "fore_l":  ("uparm_l", (205, 425), (135, 390), 31, 22, (0, 250, 300, 480)),
        "hand_l":  ("fore_l",  (135, 390), (40, 330),  32, 18, (0, 250, 300, 480)),
        "uparm_r": ("torso",   (512, 300), (598, 425), 30, 26, (505, 250, 803, 480)),
        "fore_r":  ("uparm_r", (598, 425), (668, 390), 31, 22, (505, 250, 803, 480)),
        "hand_r":  ("fore_r",  (668, 390), (765, 330), 32, 18, (505, 250, 803, 480)),
        "thigh_l": ("torso",   (352, 612), (334, 820), 20, 30, (220, 600, 402, 1091)),
        "shin_l":  ("thigh_l", (334, 820), (292, 1085), 21, 24, (220, 600, 402, 1091)),
        "thigh_r": ("torso",   (452, 612), (470, 820), 20, 30, (402, 600, 600, 1091)),
        "shin_r":  ("thigh_r", (470, 820), (505, 1085), 21, 24, (402, 600, 600, 1091)),
    },
    # eye centres for code-drawn eyelids (blink), in base pixels
    "eyes": [[371, 147], [434, 147]], "eye_r": [20, 13],
}

ROBI = {
    "base": "robi/robi_present_closed.png",
    "variants": {},
    "bones": {
        "body":  (None,    (190, 385), (190, 245), 50, 0,  None),
        "head":  ("body",  (190, 248), (190, 5),   60, 22, (0, 0, 360, 250)),
        "arm_l": ("body",  (112, 278), (86, 322),  45, 18, (0, 245, 128, 410)),
        "hand_l": ("arm_l", (86, 322), (66, 388),  46, 16, (0, 245, 128, 410)),
        "arm_r": ("body",  (268, 288), (322, 272), 45, 18, (258, 238, 438, 340)),
        "hand_r": ("arm_r", (322, 272), (432, 240), 46, 16, (258, 238, 438, 340)),
        "jet":   ("body",  (190, 395), (190, 478), 10, 10, (120, 388, 260, 478)),
    },
    "screen": True,
}


def seg_dist(px, py, a, b):
    ax, ay = a; bx, by = b
    vx, vy = bx - ax, by - ay
    L = vx * vx + vy * vy or 1
    t = np.clip(((px - ax) * vx + (py - ay) * vy) / L, 0, 1)
    return np.hypot(px - (ax + t * vx), py - (ay + t * vy))


def assign(alpha, bones):
    H, W = alpha.shape
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    names = list(bones)
    D = np.full((len(names), H, W), np.inf, np.float32)
    for k, n in enumerate(names):
        par, j, tip, z, ov, reg = bones[n]
        d = seg_dist(xx, yy, j, tip)
        if reg is not None:
            x0, y0, x1, y1 = reg
            inside = (xx >= x0) & (xx < x1) & (yy >= y0) & (yy < y1)
            d = np.where(inside, d, np.inf)
        D[k] = d
    # the root part (torso/body) takes anything not inside a limb region
    owner = np.argmin(D, axis=0)
    solid = alpha > 8
    masks = {}
    for k, n in enumerate(names):
        m = (owner == k) & solid
        par, j, tip, z, ov, reg = bones[n]
        if ov:   # overlap disc around the joint, taken from the parent's pixels
            disc = (np.hypot(xx - j[0], yy - j[1]) < ov) & solid
            m = m | disc
        # drop specks not connected to the main blob of this part
        lab, cnt = ndi.label(m)
        if cnt > 1:
            sizes = ndi.sum(m, lab, range(1, cnt + 1))
            m = np.isin(lab, [i + 1 for i, s in enumerate(sizes) if s > 0.02 * sizes.max()])
        masks[n] = m
    return masks


def build(name, spec, qc=None):
    os.makedirs(os.path.join(OUT, name), exist_ok=True)
    base = np.asarray(Image.open(os.path.join(CHAR, spec["base"])).convert("RGBA")).astype(np.float32)
    variants = {k: np.asarray(Image.open(os.path.join(CHAR, v)).convert("RGBA")).astype(np.float32)
                for k, v in spec["variants"].items()}
    masks = assign(base[..., 3], spec["bones"])
    parts = {}
    for n, m in masks.items():
        par, j, tip, z, ov, reg = spec["bones"][n]
        # soft 1px feather on the cut edges inside the body so seams do not show
        soft = ndi.gaussian_filter(m.astype(np.float32), 0.7)
        ys, xs = np.where(m)
        x0, y0, x1, y1 = xs.min() - 2, ys.min() - 2, xs.max() + 3, ys.max() + 3
        x0, y0 = max(0, x0), max(0, y0)
        files = {}
        for key, img in [("base", base)] + list(variants.items()):
            if key != "base" and n != "head":
                continue
            crop = img[y0:y1, x0:x1].copy()
            crop[..., 3] = crop[..., 3] * soft[y0:y1, x0:x1]
            fn = f"{n}.png" if key == "base" else f"{n}_{key}.png"
            Image.fromarray(np.clip(crop, 0, 255).astype(np.uint8)).save(os.path.join(OUT, name, fn), optimize=True)
            files[key] = f"rig/{name}/{fn}"
        parts[n] = {"parent": par, "joint": list(j), "tip": list(tip), "z": z,
                    "box": [int(x0), int(y0), int(x1), int(y1)], "files": files}
    meta = {"name": name, "size": [base.shape[1], base.shape[0]], "parts": parts}
    for k in ("eyes", "eye_r"):
        if k in spec:
            meta[k] = spec[k]
    if "eyes" in spec:
        # eyelid colour: the skin just above each eye (seen through the glasses)
        smp = [base[e[1] - 18:e[1] - 12, e[0] - 9:e[0] + 9, :3].reshape(-1, 3) for e in spec["eyes"]]
        meta["skin"] = [int(v) for v in np.concatenate(smp).mean(0)]
    if spec.get("screen"):
        # R.O.B.I.'s face screen (dark glass + glowing eyes) -> soft mask; the face is redrawn in code
        rgb = base[..., :3]; a = base[..., 3]
        dark = (rgb.max(2) < 80) & (a > 200)
        glow = (rgb[..., 2] > 150) & (rgb[..., 0] < 170) & (a > 0)
        dark[230:] = False; glow[230:] = False
        scr = ndi.binary_closing(dark | glow, iterations=4)
        lab, cnt = ndi.label(scr)
        sizes = ndi.sum(scr, lab, range(1, cnt + 1))
        scr = ndi.binary_fill_holes(lab == (int(np.argmax(sizes)) + 1))
        scr = ndi.binary_erosion(scr, iterations=2)
        soft = ndi.gaussian_filter(scr.astype(np.float32), 1.2)
        ys, xs = np.where(scr)
        x0, y0, x1, y1 = int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1
        mask = np.zeros((y1 - y0, x1 - x0, 4), np.uint8); mask[..., :3] = 255
        mask[..., 3] = (soft[y0:y1, x0:x1] * 255).astype(np.uint8)
        Image.fromarray(mask).save(os.path.join(OUT, name, "screen_mask.png"))
        meta["screen"] = [x0, y0, x1, y1]
        g = glow & scr
        meta["eye_color"] = [int(v) for v in rgb[g].mean(0)] if g.any() else [70, 230, 245]
    with open(os.path.join(OUT, name, "rig.json"), "w") as f:
        json.dump(meta, f, indent=1)
    print(f"{name}: {len(parts)} parts -> studio/public/rig/{name}/")
    if qc:
        cols = [(255, 80, 80), (80, 160, 255), (255, 200, 0), (0, 200, 120), (200, 90, 255), (255, 140, 0),
                (0, 220, 220), (255, 80, 200), (140, 200, 60), (120, 120, 255), (255, 170, 170), (170, 255, 170)]
        vis = np.zeros_like(base)
        for k, (n, m) in enumerate(masks.items()):
            vis[m] = list(cols[k % len(cols)]) + [255]
        im = Image.new("RGBA", (base.shape[1], base.shape[0]), (20, 30, 60, 255))
        im.alpha_composite(Image.fromarray(base.astype(np.uint8)))
        ov = Image.fromarray(vis.astype(np.uint8)); ov.putalpha(Image.fromarray((vis[..., 3] * 0.45).astype(np.uint8)))
        im.alpha_composite(ov)
        d = ImageDraw.Draw(im)
        for n, (par, j, tip, *_r) in spec["bones"].items():
            d.line([tuple(j), tuple(tip)], fill=(255, 255, 255), width=3)
            d.ellipse([j[0] - 6, j[1] - 6, j[0] + 6, j[1] + 6], fill=(255, 0, 0))
        im.convert("RGB").save(qc)


if __name__ == "__main__":
    who = sys.argv[1]
    qc = sys.argv[sys.argv.index("--qc") + 1] if "--qc" in sys.argv else None
    build(who, {"ben": BEN, "robi": ROBI}[who], qc)
