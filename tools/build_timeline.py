#!/usr/bin/env python3
"""Storyboard -> timeline.json for the Remotion studio (studio/).

    python3 tools/build_timeline.py episodes/ep01            # uses episodes/ep01/storyboard.json

Timing source:
  * vo.wav + vo_words.json        -> exact word timings from tools/elevenlabs_vo.py,
                                     mouth open/closed per frame from the VO loudness envelope.
  * episodes/<ep>/vo.wav present  -> Whisper word timestamps aligned to the script,
                                     mouth open/closed per frame from the VO loudness envelope.
  * no VO yet                     -> estimated timing (for previews / animatics only).

Any time field in the storyboard may be a number (seconds) or a reference:
  "L3"        start of line 3 (0-based)          "L3e"  end of line 3
  "W3:helm"   start of the first word of line 3 that starts with "helm" (case-insensitive)
  "W3#2"      start of word index 2 of line 3
  any reference may add an offset: "L3+0.4", "W2:jatuh-0.1"
Shots list the lines they cover; each shot starts slightly before its first line.
"""
import json, re, subprocess, sys, wave
from pathlib import Path

FPS = 30
LEAD = 0.12          # shot cut lands just before the line starts
GAP = 0.38           # estimated pause between lines (no VO)


def estimate(lines):
    t, out = 0.25, []
    for l in lines:
        words = l["text"].split()
        ws = []
        for w in words:
            d = 0.13 + 0.045 * len(re.sub(r"\W", "", w))
            ws.append({"w": w, "s": round(t, 3), "e": round(t + d, 3)})
            t += d + 0.05
            if re.search(r"[,.!?]$", w):
                t += 0.12
        out.append({"speaker": l["speaker"], "text": l["text"], "start": ws[0]["s"], "end": ws[-1]["e"], "words": ws})
        t += float(l.get("pause", GAP))
    return out


def norm(w):
    return re.sub(r"[^a-z0-9]", "", w.lower())


def align_vo(lines, vo, language="en"):
    """Whisper word timestamps, matched in order to the script words (script spelling is kept)."""
    import whisper  # openai-whisper
    model = whisper.load_model("small")
    res = model.transcribe(str(vo), language=language, word_timestamps=True,
                           initial_prompt=" ".join(l["text"] for l in lines))
    heard = [w for s in res["segments"] for w in s["words"]]
    hi, out = 0, []
    for l in lines:
        ws = []
        for w in l["text"].split():
            # look ahead a few heard words for a match; otherwise interpolate later
            best = None
            for j in range(hi, min(hi + 4, len(heard))):
                if norm(heard[j]["word"]) and (norm(heard[j]["word"]) in norm(w) or norm(w) in norm(heard[j]["word"])):
                    best = j
                    break
            if best is not None:
                ws.append({"w": w, "s": round(heard[best]["start"], 3), "e": round(heard[best]["end"], 3)})
                hi = best + 1
            else:
                ws.append({"w": w, "s": None, "e": None})
        out.append({"speaker": l["speaker"], "text": l["text"], "words": ws})
    # fill unmatched words by interpolating between neighbours
    flat = [w for l in out for w in l["words"]]
    known = [i for i, w in enumerate(flat) if w["s"] is not None]
    if not known:
        sys.exit("Whisper could not match the script to the VO. Check the recording and the script text.")
    for i, w in enumerate(flat):
        if w["s"] is None:
            a = max([k for k in known if k < i], default=None)
            b = min([k for k in known if k > i], default=None)
            if a is None: w["s"] = max(0, flat[b]["s"] - 0.3 * (b - i))
            elif b is None: w["s"] = flat[a]["e"] + 0.3 * (i - a)
            else: w["s"] = flat[a]["e"] + (flat[b]["s"] - flat[a]["e"]) * (i - a) / (b - a)
            w["e"] = w["s"] + 0.25
    for l in out:
        l["start"], l["end"] = l["words"][0]["s"], l["words"][-1]["e"]
    return out


def envelope(vo, lines, total):
    """Per-speaker mouth frames from the VO loudness, with hysteresis."""
    import numpy as np
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(vo), "-ac", "1", "-ar", "16000", "-f", "s16le", "-"],
                         capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.int16).astype(np.float32) / 32768
    hop = 16000 // FPS
    n = int(total * FPS)
    rms = np.array([np.sqrt(np.mean(x[i * hop:(i + 1) * hop] ** 2) + 1e-9) for i in range(n)])
    db = 20 * np.log10(rms)
    ref = np.percentile(db[db > -60], 90) if (db > -60).any() else -20
    on, off = ref - 14, ref - 20
    mouth = {"ben": [0] * n, "robi": [0] * n}
    state = 0
    for f in range(n):
        t = f / FPS
        who = next((l["speaker"] for l in lines if l["start"] - 0.05 <= t <= l["end"] + 0.05), None)
        state = 1 if db[f] > on else 0 if db[f] < off else state
        if who and state:
            mouth[who][f] = 1
    # smooth cadence: open runs >= 3 frames, closed gaps inside speech >= 2 frames
    for m in mouth.values():
        for f in range(1, n - 1):
            if m[f] == 0 and m[f - 1] == 1 and m[f + 1] == 1:
                m[f] = 1
        f = 0
        while f < n:
            if m[f] == 1:
                g = f
                while g < n and m[g] == 1:
                    g += 1
                for k in range(g, min(n, f + 3)):
                    m[k] = 1
                f = max(g, f + 3)
            else:
                f += 1
    return mouth


def resolver(lines):
    def word_index(li, key):
        ws = lines[li]["words"]
        if key.startswith("#"):
            return ws[int(key[1:])]
        k = norm(key)
        for w in ws:
            if norm(w["w"]).startswith(k):
                return w
        raise SystemExit(f"word '{key}' not found in line {li}: {lines[li]['text']}")

    def r(v):
        if isinstance(v, (int, float)):
            return float(v)
        m = re.fullmatch(r"(L(\d+)(e?)|W(\d+)([:#][^+\-]+))([+\-][\d.]+)?", v.strip())
        if not m:
            raise SystemExit(f"bad time reference: {v}")
        off = float(m.group(6) or 0)
        if m.group(2) is not None:
            l = lines[int(m.group(2))]
            return round((l["end"] if m.group(3) else l["start"]) + off, 3)
        key = m.group(5)
        return round(word_index(int(m.group(4)), key[1:] if key[0] == ":" else key)["s"] + off, 3)
    return r


def main():
    ep_dir = Path(sys.argv[1])
    sb = json.loads((ep_dir / "storyboard.json").read_text())
    vo = ep_dir / "vo.wav"
    words_file = ep_dir / "vo_words.json"          # written by tools/elevenlabs_vo.py: exact timings, no Whisper
    if vo.exists() and words_file.exists():
        lines = json.loads(words_file.read_text())
    elif vo.exists():
        lines = align_vo(sb["lines"], vo, sb.get("language", "en"))
    else:
        lines = estimate(sb["lines"])
    r = resolver(lines)
    total = round(lines[-1]["end"] + sb.get("tail", 1.6), 2)

    shots = []
    for i, s in enumerate(sb["shots"]):
        start = 0.0 if i == 0 else max(0.0, lines[s["lines"][0]]["start"] - LEAD) if "lines" in s else r(s["start"])
        shot = {k: v for k, v in s.items() if k not in ("lines", "start")}
        shot["start"] = round(start, 3)
        for who in ("ben", "robi"):
            if who in shot:
                c = dict(shot[who])
                if "poses" in c:
                    c["poses"] = [[r(t), p] for t, p in c["poses"]]
                if "blinkAt" in c:
                    c["blinkAt"] = [r(t) for t in c["blinkAt"]]
                shot[who] = c
        if "shake" in shot:
            shot["shake"] = [r(t) for t in shot["shake"]]
        shots.append(shot)
    for i, s in enumerate(shots):
        s["end"] = shots[i + 1]["start"] if i + 1 < len(shots) else total

    def times(obj, keys):
        o = dict(obj)
        for k in keys:
            if k in o:
                o[k] = r(o[k])
        return o

    cards = []
    for c in sb.get("cards", []):
        c = times(c, ["start", "end"])
        c["items"] = [times(it, ["at", "markAt"]) for it in c["items"]]
        cards.append(c)
    stickers = [times(s, ["at", "end"]) for s in sb.get("stickers", [])]
    recap = None
    if "recap" in sb:
        recap = times(sb["recap"], ["start"])
        recap["items"] = [times(it, ["at"]) for it in recap["items"]]
    title = times(sb["title"], ["until"]) if "title" in sb else None

    out = {
        "durationSec": total,
        "vo": f"episodes/{ep_dir.name}/vo.wav" if vo.exists() else None,
        "bgm": sb.get("bgm"),
        "sfx": sb.get("sfx", {}),
        "title": title, "lines": lines, "shots": shots, "cards": cards, "stickers": stickers, "recap": recap,
    }
    if vo.exists():
        out["mouth"] = envelope(vo, lines, total)
    (ep_dir / "timeline.json").write_text(json.dumps(out, ensure_ascii=False, indent=1))
    print(f"timeline.json: {total:.1f}s, {len(lines)} lines, {len(shots)} shots, "
          f"timing from {'VO' if vo.exists() else 'estimate (no vo.wav yet)'}")


if __name__ == "__main__":
    main()
