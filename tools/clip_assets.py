#!/usr/bin/env python3
"""AI-video character clips -> transparent, stabilised, loopable motion assets for studio/.

Step 1, matte every frame (slow, run once per source clip):
    python3 tools/clip_assets.py matte assets/character/clips/src/clipA.mp4 ben
Step 2, cut the segments listed in assets/character/clips/segments.json:
    python3 tools/clip_assets.py cut

matte: frames -> ISNet alpha (rembg) -> alpha smoothed over neighbouring frames (no edge flicker)
       -> white/grey un-blended from soft edges -> RGBA PNGs in a work folder (not in git),
       plus a per-frame anchor (feet point for Ben, body centre for R.O.B.I.).
cut:   per segment: frames start..end, locked to one anchor (no sliding), optional seamless loop
       (best matching frame pair near the ends, short cross-fade), cropped to the union box,
       encoded as WebM VP9 with alpha -> studio/public/clips/<name>.webm + clips.json.
"""
import json, os, subprocess, sys, glob
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
WORK = os.path.expanduser("~/.cache/hse-clips")
OUT = os.path.join(ROOT, "studio", "public", "clips")
SEG = os.path.join(ROOT, "assets", "character", "clips", "segments.json")


def matte(src, who):
    from rembg import new_session, remove
    name = os.path.splitext(os.path.basename(src))[0]
    d = os.path.join(WORK, name)
    os.makedirs(os.path.join(d, "raw"), exist_ok=True)
    os.makedirs(os.path.join(d, "rgba"), exist_ok=True)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, os.path.join(d, "raw", "%05d.png")], check=True)
    fps = eval(subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v", "-show_entries", "stream=r_frame_rate",
                               "-of", "csv=p=0", src], capture_output=True, text=True).stdout.strip())
    files = sorted(glob.glob(os.path.join(d, "raw", "*.png")))
    s = new_session("isnet-general-use")
    os.makedirs(os.path.join(d, "mask"), exist_ok=True)
    for i, f in enumerate(files):
        mp = os.path.join(d, "mask", os.path.basename(f))
        if not os.path.exists(mp):
            remove(Image.open(f).convert("RGB"), session=s, only_mask=True).save(mp)
        if i % 50 == 0:
            print(f"{name}: matte {i}/{len(files)}", flush=True)
    rd = lambda k: np.asarray(Image.open(os.path.join(d, "mask", os.path.basename(files[min(max(k, 0), len(files) - 1)])))).astype(np.float32) / 255
    anchors = []
    for i, f in enumerate(files):
        rgb = np.asarray(Image.open(f).convert("RGB")).astype(np.float32)
        a = np.clip(0.25 * rd(i - 1) + 0.5 * rd(i) + 0.25 * rd(i + 1), 0, 1)   # temporal smoothing
        a = np.clip((a - 0.12) / 0.88, 0, 1)            # drop faint haze / soft floor shadow around the figure
        if who == "robi":
            # the matte model treats the cyan jet glow as background: keep clearly cyan pixels
            r_, g_, b_ = rgb[..., 0], rgb[..., 1], rgb[..., 2]
            chroma = rgb.max(2) - rgb.min(2)
            cyan = (b_ > r_ + 35) & (g_ > r_ + 20) & (chroma > 45)
            a = np.where(cyan, np.maximum(a, np.clip((chroma - 40) / 90, 0, 1)), a)
        # background colour estimate from the frame border (white or light grey)
        border = np.concatenate([rgb[:8].reshape(-1, 3), rgb[-8:].reshape(-1, 3), rgb[:, :8].reshape(-1, 3), rgb[:, -8:].reshape(-1, 3)])
        bg = np.median(border, axis=0)
        al = np.clip(a, 1e-3, 1)[..., None]
        fg = np.clip((rgb - bg * (1 - al)) / al, 0, 255)
        Image.fromarray(np.dstack([fg, a * 255]).astype(np.uint8)).save(os.path.join(d, "rgba", os.path.basename(f)))
        ys, xs = np.where(a > 0.5)
        if who == "ben":   # feet: lowest 3% of the figure
            low = ys > ys.max() - (ys.max() - ys.min()) * 0.03
            anchors.append([float(xs[low].mean()), float(ys.max())])
        else:              # floating robot: body centre of mass
            anchors.append([float(xs.mean()), float(ys.mean())])
    json.dump({"fps": fps, "who": who, "frames": len(files), "anchors": anchors, "size": list(Image.open(files[0]).size)},
              open(os.path.join(d, "meta.json"), "w"))
    print(f"{name}: matted {len(files)} frames at {fps} fps")


def cut(only=None):
    segs = json.load(open(SEG))
    if only:
        segs = [x for x in segs if x["name"] in only]
    os.makedirs(OUT, exist_ok=True)
    index = json.load(open(os.path.join(OUT, "clips.json"))) if os.path.exists(os.path.join(OUT, "clips.json")) else {}
    for seg in segs:
        d = os.path.join(WORK, seg["clip"])
        meta = json.load(open(os.path.join(d, "meta.json")))
        fps = meta["fps"]
        i0, i1 = int(round(seg["start"] * fps)), int(round(seg["end"] * fps))
        files = sorted(glob.glob(os.path.join(d, "rgba", "*.png")))[i0:i1]
        anc = np.array(meta["anchors"][i0:i1])
        # stabilise: lock to the median anchor, using a lightly smoothed anchor track
        smooth = ndi.median_filter(anc, size=(5, 1), mode="nearest")
        target = np.median(smooth, axis=0) if not seg.get("keep_motion") else smooth[0]
        frames = []
        for f, a in zip(files, smooth):
            im = np.asarray(Image.open(f)).astype(np.float32)
            if seg.get("largest_only", True):
                # keep only the character: drop stray objects the generator put at the frame edge
                solid = im[..., 3] > 40
                lab, n = ndi.label(ndi.binary_dilation(solid, iterations=6))
                if n > 1:
                    sizes = ndi.sum(solid, lab, range(1, n + 1))
                    keep = (lab == int(np.argmax(sizes)) + 1)
                    im[..., 3] *= keep
            dx, dy = target - a
            if seg.get("lock_y") is False:
                dy = 0
            im = ndi.shift(im, (dy, dx, 0), order=1, mode="constant")
            frames.append(im)
        if seg.get("loop"):
            # pick the end frame that best matches the first frames, then cross-fade 6 frames
            n = len(frames)
            probe = [frames[k][::8, ::8] for k in range(n)]
            best, bi = 1e18, n - 1
            for k in range(int(n * 0.6), n):
                err = float(np.mean((probe[k] - probe[0]) ** 2))
                if err < best:
                    best, bi = err, k
            frames = frames[:bi]
            xf = min(6, len(frames) // 4)
            for k in range(xf):
                w = (k + 1) / (xf + 1)
                frames[-xf + k] = frames[-xf + k] * (1 - w) + frames[k] * w
        alpha = np.max([f[..., 3] for f in frames], axis=0)
        ys, xs = np.where(alpha > 8)
        pad = 12
        y0, y1 = max(0, ys.min() - pad), ys.max() + pad
        x0, x1 = max(0, xs.min() - pad), xs.max() + pad
        y1 += (y1 - y0) % 2; x1 += (x1 - x0) % 2   # even size for the encoder
        tmp = os.path.join(WORK, "_seg")
        if os.path.isdir(tmp):
            for f in glob.glob(os.path.join(tmp, "*.png")):
                os.remove(f)
        os.makedirs(tmp, exist_ok=True)
        jet = []
        for k, im in enumerate(frames):
            crop = np.clip(im[y0:y1, x0:x1], 0, 255)
            Image.fromarray(crop.astype(np.uint8)).save(os.path.join(tmp, f"{k:05d}.png"))
            if meta["who"] == "robi":
                # jet nozzle per frame: the lowest cyan blob that sits below the body's centre
                # (the face screen glows cyan too, so "any cyan" is not enough)
                c = crop[..., :3]; al = crop[..., 3] > 80
                cy_ = al & (c[..., 2] > c[..., 0] + 35) & (c[..., 1] > c[..., 0] + 20)
                ys_a, xs_a = np.where(al)
                mid = ys_a.mean() if len(ys_a) else crop.shape[0] / 2
                lab_, n_ = ndi.label(ndi.binary_dilation(cy_, iterations=2))
                best = None
                for q in range(1, n_ + 1):
                    m_ = (lab_ == q) & cy_
                    if m_.sum() < 40:
                        continue
                    yq, xq = np.where(m_)
                    if yq.mean() < mid:
                        continue
                    if best is None or yq.mean() > best[0]:
                        best = (yq.mean(), yq, xq)
                if best is not None:
                    _, yq, xq = best
                    top = yq < yq.min() + max(4, (yq.max() - yq.min()) * 0.15)
                    jet.append([float(xq[top].mean()), float(yq.min()), float(xq[top].max() - xq[top].min() + 1)])
                else:
                    jet.append(jet[-1] if jet else [float(xs_a.mean()), float(ys_a.max()), 60.0])
        out = os.path.join(OUT, f"{seg['name']}.webm")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-framerate", str(fps), "-i", os.path.join(tmp, "%05d.png"),
                        "-c:v", "libvpx-vp9", "-pix_fmt", "yuva420p", "-b:v", "0", "-crf", "26", "-row-mt", "1",
                        "-auto-alt-ref", "0", out], check=True)
        Image.fromarray(np.clip(frames[0][y0:y1, x0:x1], 0, 255).astype(np.uint8)).save(os.path.join(OUT, f"{seg['name']}.png"))
        # standing figure height in the first frame: lets the renderer show every clip at one body size
        a0 = frames[0][..., 3] > 128
        ys0 = np.where(a0.any(1))[0]
        fig_h = float(target[1] - ys0.min()) if len(ys0) else float(y1 - y0)
        index[seg["name"]] = {"fig_h": fig_h, "file": f"clips/{seg['name']}.webm", "poster": f"clips/{seg['name']}.png", "who": meta["who"],
                              "fps": fps, "frames": len(frames), "dur": len(frames) / fps, "size": [int(x1 - x0), int(y1 - y0)],
                              "anchor": [float(target[0] - x0), float(target[1] - y0)], "loop": bool(seg.get("loop")),
                              "tags": seg.get("tags", []), **({"jet": [[round(v, 1) for v in j] for j in jet]} if jet else {})}
        print(f"{seg['name']}: {len(frames)} frames, {len(frames)/fps:.2f}s, loop={bool(seg.get('loop'))}")
    json.dump(index, open(os.path.join(OUT, "clips.json"), "w"), indent=1)


if __name__ == "__main__":
    if sys.argv[1] == "matte":
        matte(sys.argv[2], sys.argv[3])
    else:
        cut(sys.argv[2:])
