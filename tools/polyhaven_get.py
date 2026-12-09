#!/usr/bin/env python3
"""Download CC0 models / textures / HDRIs from Poly Haven (polyhaven.com, CC0: free for any use).

    python3 tools/polyhaven_get.py models barrel_03 metal_toolbox ...      # glTF 1k into assets/3d/polyhaven/<id>/
    python3 tools/polyhaven_get.py hdris studio_small_09                    # 1k .hdr
    python3 tools/polyhaven_get.py textures concrete_floor_02               # 1k diffuse/rough/normal (jpg)
A CREDITS.md line is appended per asset (not required by CC0, kept for our records).
"""
import json, os, sys, urllib.request

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
DST = os.path.join(ROOT, "assets", "3d", "polyhaven")
API = "https://api.polyhaven.com"


def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "hse-studio"}), timeout=120) as r:
        return r.read()


def save(url, path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    if not os.path.exists(path):
        open(path, "wb").write(get(url))


def main():
    kind, ids = sys.argv[1], sys.argv[2:]
    for aid in ids:
        files = json.loads(get(f"{API}/files/{aid}"))
        out = os.path.join(DST, aid)
        if kind == "models":
            g = files["gltf"]["1k"]["gltf"]
            save(g["url"], os.path.join(out, os.path.basename(g["url"])))
            for rel, inc in g.get("include", {}).items():
                save(inc["url"], os.path.join(out, rel))
        elif kind == "hdris":
            h = files["hdri"]["1k"]["hdr"]
            save(h["url"], os.path.join(out, os.path.basename(h["url"])))
        elif kind == "textures":
            for m in ("Diffuse", "Rough", "nor_gl"):
                if m in files:
                    f = files[m]["1k"].get("jpg") or files[m]["1k"].get("png")
                    save(f["url"], os.path.join(out, os.path.basename(f["url"])))
        with open(os.path.join(DST, "CREDITS.md"), "a") as c:
            c.write(f"- {aid} ({kind}) - Poly Haven, CC0 - https://polyhaven.com/a/{aid}\n")
        print("ok", kind, aid)


if __name__ == "__main__":
    main()
