#!/usr/bin/env python3
"""Clean character sprites with an AI matting model (ISNet via rembg). Replaces clean_sprites.py.

    python3 tools/matte_sprites.py                      # every sprite, from the raw cuts in git
    python3 tools/matte_sprites.py ben_hips robi_wave   # only these poses
    python3 tools/matte_sprites.py --from-files ...     # use the PNGs on disk as the source instead of git
    python3 tools/matte_sprites.py --qc sheet.jpg       # contact sheet on navy for review

Why: the sprites were cut from white panels; white left between fingers, between arm and body,
and as halos around R.O.B.I.'s glows. A matting model separates the character from the white
properly, with soft edges. Steps per sprite:
  1. composite the raw cut on white (the way it was generated)
  2. ISNet alpha matte
  3. keep coloured glows the matte tends to fade (R.O.B.I.'s jet, the alarm light, confetti, the
     bulb): where the raw pixel is clearly coloured, the raw alpha wins; white/grey halos still go
  4. un-blend the white from semi-transparent edge pixels (no light rim on dark scenes)
  5. Ben's _open sprite = _closed sprite + the feathered mouth area only (no face jitter)
Needs: pip install "rembg[cpu]"  (the model downloads once, ~180 MB). Memory: one image at a time.
"""
import glob, io, os, subprocess, sys
import numpy as np
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
CHAR = os.path.join(ROOT, "assets", "character")
RAW_COMMIT = "6a380cc"          # commit holding the raw cuts

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from clean_sprites import mouth_box, mouth_patch  # noqa: E402  (reuse the mouth tools)


def raw_image(path, from_files):
    if from_files:
        return Image.open(path).convert("RGBA")
    rel = os.path.relpath(path, ROOT)
    data = subprocess.run(["git", "-C", ROOT, "show", f"{RAW_COMMIT}:{rel}"], capture_output=True).stdout
    return Image.open(io.BytesIO(data)).convert("RGBA") if data else Image.open(path).convert("RGBA")


def matte(raw, session):
    from rembg import remove
    white = Image.new("RGBA", raw.size, (255, 255, 255, 255))
    white.alpha_composite(raw)
    rgb = np.asarray(white.convert("RGB")).astype(np.float32)
    a = np.asarray(remove(white.convert("RGB"), session=session, only_mask=True)).astype(np.float32) / 255
    ra = np.asarray(raw).astype(np.float32)[..., 3] / 255
    chroma = rgb.max(2) - rgb.min(2)
    coloured = (chroma > 60) & (ra > 0)
    a = np.where(coloured, np.maximum(a, ra * np.clip((chroma - 60) / 60, 0, 1)), a)
    a = np.minimum(a, np.maximum(ra, 0))            # never add pixels the raw cut did not have
    al = np.clip(a, 1e-3, 1)[..., None]
    fg = np.clip((rgb - 255 * (1 - al)) / al, 0, 255)
    return np.dstack([fg, a * 255]).astype(np.float32)


def main():
    argv = sys.argv[1:]
    from_files = "--from-files" in argv
    argv = [x for x in argv if x != "--from-files"]
    qc = None
    if "--qc" in argv:
        k = argv.index("--qc"); qc = argv[k + 1]; argv = argv[:k] + argv[k + 2:]
    from rembg import new_session
    session = new_session("isnet-general-use")
    stems = sorted({os.path.basename(p)[:-4].rsplit("_", 1)[0] for p in glob.glob(f"{CHAR}/*/*.png")})
    if argv:
        stems = [s for s in stems if s in argv]
    tiles = []
    for stem in stems:
        who = stem.split("_")[0]
        files = sorted(glob.glob(f"{CHAR}/{who}/{stem}_*.png"))
        raws = {f: raw_image(f, from_files) for f in files}
        out = {f: matte(r, session) for f, r in raws.items()}
        c, o = f"{CHAR}/{who}/{stem}_closed.png", f"{CHAR}/{who}/{stem}_open.png"
        if who == "ben" and c in raws and o in raws:
            rc = np.asarray(raws[c]).astype(np.float32); ro = np.asarray(raws[o]).astype(np.float32)
            box = mouth_box(rc, ro)
            if box is not None:
                out[o] = mouth_patch(out[c], out[o], box)
            print(f"{stem}: mouth patch {'ok' if box is not None else 'SKIPPED (check by eye)'}")
        for f, a in out.items():
            Image.fromarray(np.clip(a, 0, 255).round().astype(np.uint8)).save(f, optimize=True)
            print("matted", os.path.basename(f))
            if qc:
                im = Image.new("RGBA", (a.shape[1], a.shape[0]), (20, 30, 60, 255))
                im.alpha_composite(Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)))
                t = im.convert("RGB"); t.thumbnail((300, 560)); tiles.append(t)
    if qc and tiles:
        cols = 10; rows = (len(tiles) + cols - 1) // cols
        S = Image.new("RGB", (cols * 300, rows * 560), (20, 30, 60))
        for k, t in enumerate(tiles):
            S.paste(t, ((k % cols) * 300, (k // cols) * 560))
        S.save(qc, quality=85)


if __name__ == "__main__":
    main()
