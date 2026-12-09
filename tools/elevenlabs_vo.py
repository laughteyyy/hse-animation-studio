#!/usr/bin/env python3
"""Generate the episode VO with the approved ElevenLabs designed voices.

    python3 tools/elevenlabs_vo.py episodes/ep01            # all lines (cached lines are reused)
    python3 tools/elevenlabs_vo.py episodes/ep01 --redo 3 7  # regenerate lines 3 and 7 only

Reads:   assets/voices.json            voice IDs and locked settings per character
         episodes/<ep>/storyboard.json lines (speaker + text, optional "pause" after a line)
Writes:  episodes/<ep>/vo_lines/NN_<speaker>.wav   one processed take per line (cache)
         episodes/<ep>/vo.wav                     all lines joined with the pauses
         episodes/<ep>/vo_words.json              word timings from ElevenLabs' alignment
                                                  (build_timeline.py uses them instead of Whisper)

Auth: the ElevenLabs key is stored as a network secret for api.elevenlabs.io in the cloud
environment and added to each request by the proxy; locally, set ELEVENLABS_API_KEY.
Consistency: same voice ID, model, voice settings and seed for every line, previous/next
text passed for natural flow, then one fixed processing chain per character.
"""
import base64, hashlib, json, os, re, subprocess, sys, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
API = "https://api.elevenlabs.io/v1/text-to-speech/{vid}/with-timestamps?output_format=pcm_44100"
SR = 44100

# Fixed processing per character. R.O.B.I.'s robot colour is light on purpose: warm, playful, readable.
CHAIN = {
    "ben": "highpass=f=80,acompressor=threshold=-20dB:ratio=3:attack=5:release=80,loudnorm=I=-16:TP=-1.5:LRA=7",
    "robi": ("highpass=f=110,"
             "asplit[a][b];[b]asetrate=44100*1.012,aresample=44100,adelay=9|9[b2];"
             "[a][b2]amix=inputs=2:weights=1 0.45,"
             "flanger=delay=1.5:depth=1.2:speed=0.35:width=60,"
             "equalizer=f=3200:t=q:w=1.2:g=3,"
             "acompressor=threshold=-20dB:ratio=3:attack=5:release=80,loudnorm=I=-16:TP=-1.5:LRA=7"),
}


def tts(voice, text, prev_text, next_text):
    body = {
        "text": text,
        "model_id": voice.get("model_id", "eleven_multilingual_v2"),
        "voice_settings": voice.get("voice_settings", {}),
        "previous_text": prev_text or None,
        "next_text": next_text or None,
    }
    if "seed" in voice:
        body["seed"] = voice["seed"]
    req = urllib.request.Request(
        API.format(vid=voice["voice_id"]),
        data=json.dumps(body).encode(),
        headers={"Content-Type": "application/json",
                 # the proxy replaces this with the stored secret
                 "xi-api-key": os.environ.get("ELEVENLABS_API_KEY", "set-by-proxy")},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            return json.load(r)
    except urllib.error.HTTPError as e:
        sys.exit(f"ElevenLabs {e.code}: {e.read().decode()[:300]}")


def words_from_alignment(al, text):
    chars, st, en = al["characters"], al["character_start_times_seconds"], al["character_end_times_seconds"]
    out, cur, s = [], "", None
    for c, a, b in zip(chars, st, en):
        if c.isspace():
            if cur:
                out.append({"w": cur, "s": s, "e": last})
            cur, s = "", None
            continue
        if s is None:
            s = a
        cur += c
        last = b
    if cur:
        out.append({"w": cur, "s": s, "e": last})
    return out


def process(raw_pcm, who, dst):
    tmp = dst.with_suffix(".raw")
    tmp.write_bytes(raw_pcm)
    chain = CHAIN[who]
    flt = ["-filter_complex", chain] if ";" in chain else ["-af", chain]
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "s16le", "-ar", str(SR), "-ac", "1", "-i", str(tmp),
                    *flt, "-ar", str(SR), "-ac", "1", str(dst)], check=True)
    tmp.unlink()


def main():
    ep = Path(sys.argv[1])
    redo = {int(x) for x in sys.argv[sys.argv.index("--redo") + 1:]} if "--redo" in sys.argv else set()
    voices = json.loads((ROOT / "assets" / "voices.json").read_text())
    for who in ("ben", "robi"):
        if not voices.get(who, {}).get("voice_id") or "PASTE" in voices[who]["voice_id"]:
            sys.exit(f"assets/voices.json: set the ElevenLabs voice_id for {who}")
    sb = json.loads((ep / "storyboard.json").read_text())
    lines = sb["lines"]
    cache = ep / "vo_lines"
    cache.mkdir(exist_ok=True)

    words_all, t, parts = [], 0.25, []
    for i, l in enumerate(lines):
        who, text = l["speaker"], l["text"]
        v = voices[who]
        key = hashlib.sha1(json.dumps([text, v], sort_keys=True).encode()).hexdigest()[:10]
        wav, meta = cache / f"{i:02d}_{who}.wav", cache / f"{i:02d}_{who}.json"
        old = json.loads(meta.read_text()) if meta.exists() else {}
        if i in redo or old.get("key") != key or not wav.exists():
            prev = lines[i - 1]["text"] if i and lines[i - 1]["speaker"] == who else None
            nxt = lines[i + 1]["text"] if i + 1 < len(lines) and lines[i + 1]["speaker"] == who else None
            res = tts(v, text, prev, nxt)
            process(base64.b64decode(res["audio_base64"]), who, wav)
            ws = words_from_alignment(res.get("normalized_alignment") or res["alignment"], text)
            meta.write_text(json.dumps({"key": key, "words": ws}, ensure_ascii=False))
            print(f"line {i:02d} {who}: generated")
        ws = json.loads(meta.read_text())["words"]
        # keep the script's spelling, timings from ElevenLabs
        script_words = text.split()
        if len(script_words) == len(ws):
            for w, sw in zip(ws, script_words):
                w["w"] = sw
        dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(wav)],
                                   capture_output=True, text=True).stdout)
        words_all.append({"speaker": who, "text": text,
                          "words": [{"w": w["w"], "s": round(t + w["s"], 3), "e": round(t + w["e"], 3)} for w in ws]})
        parts.append((t, wav))
        t += dur + float(l.get("pause", 0.35))

    # assemble vo.wav: each take placed at its start time
    inputs, filt = [], []
    for k, (start, wav) in enumerate(parts):
        inputs += ["-i", str(wav)]
        ms = int(start * 1000)
        filt.append(f"[{k}]adelay={ms}|{ms}[d{k}]")
    filt.append("".join(f"[d{k}]" for k in range(len(parts))) + f"amix=inputs={len(parts)}:normalize=0[out]")
    subprocess.run(["ffmpeg", "-v", "error", "-y", *inputs, "-filter_complex", ";".join(filt), "-map", "[out]",
                    "-ar", str(SR), "-ac", "1", str(ep / "vo.wav")], check=True)
    for l in words_all:
        l["start"], l["end"] = l["words"][0]["s"], l["words"][-1]["e"]
    (ep / "vo_words.json").write_text(json.dumps(words_all, ensure_ascii=False, indent=1))
    print(f"vo.wav: {t:.1f}s, {len(lines)} lines -> now run tools/build_timeline.py {ep}")


if __name__ == "__main__":
    main()
