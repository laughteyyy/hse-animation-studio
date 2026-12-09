#!/usr/bin/env python3
"""Depth maps for backgrounds (2.5D camera in studio/: real parallax from a single image).

    python3 tools/depth_maps.py                 # every assets/backgrounds/*.jpg|png
    python3 tools/depth_maps.py bg_gudang       # one background

Model: Depth Anything V2 small (ONNX, ~100 MB, downloaded once from GitHub releases to
~/.cache/hse-depth/). Output: assets/backgrounds/depth/<name>.png, white = near.
"""
import glob, os, sys, urllib.request
import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
BG = os.path.join(ROOT, "assets", "backgrounds")
URL = "https://github.com/fabio-sim/Depth-Anything-ONNX/releases/download/v2.0.0/depth_anything_v2_vits.onnx"
MODEL = os.path.expanduser("~/.cache/hse-depth/depth_anything_v2_vits.onnx")


def main():
    import onnxruntime as ort
    if not os.path.exists(MODEL):
        os.makedirs(os.path.dirname(MODEL), exist_ok=True)
        print("downloading depth model ...")
        urllib.request.urlretrieve(URL, MODEL)
    s = ort.InferenceSession(MODEL, providers=["CPUExecutionProvider"])
    inp = s.get_inputs()[0].name
    files = sorted(glob.glob(f"{BG}/*.jpg") + glob.glob(f"{BG}/*.png"))
    if sys.argv[1:]:
        files = [f for f in files if os.path.splitext(os.path.basename(f))[0] in sys.argv[1:]]
    os.makedirs(os.path.join(BG, "depth"), exist_ok=True)
    for f in files:
        im = Image.open(f).convert("RGB")
        x = np.asarray(im.resize((518, 518), Image.BICUBIC)).astype(np.float32) / 255
        x = ((x - [0.485, 0.456, 0.406]) / [0.229, 0.224, 0.225]).transpose(2, 0, 1)[None].astype(np.float32)
        d = np.squeeze(s.run(None, {inp: x})[0])
        d = (d - d.min()) / (d.max() - d.min() + 1e-6)
        out = Image.fromarray((d * 255).astype(np.uint8)).resize(im.size, Image.BICUBIC)
        out = out.filter(ImageFilter.GaussianBlur(2))   # soft edges -> fewer tearing artefacts
        name = os.path.splitext(os.path.basename(f))[0]
        out.save(os.path.join(BG, "depth", f"{name}.png"))
        print("depth", name)


if __name__ == "__main__":
    main()
