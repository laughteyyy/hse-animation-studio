"""Score, paper foley and narration from out/events.json -> out/mix.wav (48 kHz stereo).
Everything is synthesised (numpy): oom-pah tuba, xylophone, glockenspiel, low strings, timpani, paper sounds.
Run with the library's venv:  "$LIB/.venv/bin/python" mix.py"""
import json, os, sys
import numpy as np
import soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__))
LIB = os.environ.get('LIB', os.path.expanduser('~/lemo-opuscar'))
sys.path.insert(0, os.path.join(LIB, 'core', 'audio'))
import sfx as S  # noqa: E402

SR = S.SR
ev = json.load(open(os.path.join(HERE, 'events.json')))
DUR = ev.get('DUR') or ev.get('dur'); EV = ev.get('EV') or ev.get('events') or ev.get('ev')
N = int(DUR * SR) + SR
music = np.zeros((N, 2)); fol = np.zeros((N, 2)); voice = np.zeros((N, 2))

def put(buf, x, at, g=1.0, pan=0.0):
    i = int(at * SR)
    if i >= N or i < 0: return
    x = x[: N - i]
    l, r = np.sqrt(0.5 * (1 - pan)), np.sqrt(0.5 * (1 + pan))
    buf[i:i + len(x), 0] += x * g * l; buf[i:i + len(x), 1] += x * g * r

def tt(d): return np.arange(int(d * SR)) / SR
def midi(n): return 440 * 2 ** ((n - 69) / 12)

# ---------------- instruments ----------------
def tuba(n, d, v=0.5):
    t = tt(d); f = midi(n)
    x = np.sin(2 * np.pi * f * t) + 0.5 * np.sin(4 * np.pi * f * t) + 0.25 * np.sin(6 * np.pi * f * t)
    env = np.minimum(1, t / 0.02) * np.exp(-t / (d * 0.9))
    return S.lp(x * env, 1800) * v
def xylo(n, v=0.4):
    t = tt(0.45); f = midi(n)
    x = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * f * 3.9 * t) * np.exp(-t / 0.03)
    return x * np.exp(-t / 0.12) * v
def glock(n, v=0.3):
    t = tt(1.4); f = midi(n)
    return (np.sin(2 * np.pi * f * t) + 0.25 * np.sin(2 * np.pi * f * 2.76 * t)) * np.exp(-t / 0.5) * v
def strings(n, d, v=0.25):
    t = tt(d); f = midi(n)
    x = sum(np.sin(2 * np.pi * f * k * (1 + 0.003 * np.sin(2 * np.pi * 5 * t)) * t) / k for k in range(1, 6))
    env = np.minimum(1, t / 0.6) * np.minimum(1, (d - t) / 0.6)
    return S.lp(x * env, 2500) * v
def timpani(v=0.9):
    t = tt(2.2); f = 62 * (1 + 0.15 * np.exp(-t / 0.05))
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.7) + 0.2 * S.lp(S.noise(2.2), 300) * np.exp(-t / 0.08)) * v
def tremolo(d, v=0.05):
    t = tt(d); return S.bp(S.noise(d), 3000, 6000) * (0.5 + 0.5 * np.sin(2 * np.pi * 14 * t)) * v

# ---------------- paper foley ----------------
def slap(v=1.0):
    crack = S.hp(S.noise(0.05), 2500) * np.exp(-tt(0.05) / 0.008)
    body = S.bp(S.noise(0.18), 300, 2500) * np.exp(-tt(0.18) / 0.04)
    low = np.sin(2 * np.pi * 70 * tt(0.25)) * np.exp(-tt(0.25) / 0.06)
    x = np.zeros(int(0.25 * SR)); x[:len(crack)] += crack * 0.8; x[:len(body)] += body; x += low * 0.7
    return S.norm(x, 0.9) * v
def snip(v=0.8):
    x = np.zeros(int(0.3 * SR))
    for k, at in enumerate([0, 0.06]):
        c = S.bp(S.noise(0.03), 3000 + 800 * k, 9000) * np.exp(-tt(0.03) / 0.004)
        i = int(at * SR); x[i:i + len(c)] += c
    ring = np.sin(2 * np.pi * 5200 * tt(0.2)) * np.exp(-tt(0.2) / 0.05) * 0.15
    x[int(0.06 * SR):int(0.06 * SR) + len(ring)] += ring
    return S.norm(x, 0.8) * v
def press(v=0.6):
    d = 0.9; t = tt(d); x = S.bp(S.noise(d), 200, 1800) * np.minimum(1, t / 0.3) * np.exp(-np.maximum(0, t - 0.4) / 0.2)
    return S.norm(x, 0.5) * v
def tear(v=0.6):
    d = 0.5; t = tt(d); x = S.bp(S.noise(d), 1500, 7000) * (0.6 + 0.4 * np.sign(np.sin(2 * np.pi * 37 * t))) * np.exp(-t / 0.25)
    return S.norm(x, 0.6) * v
def puff(v=0.5): d = 0.6; t = tt(d); return S.lp(S.noise(d), 900) * np.minimum(1, t / 0.05) * np.exp(-t / 0.2) * v * 0.8
def cough(v=0.8):
    x = np.zeros(int(0.7 * SR))
    for at in (0, 0.22):
        c = S.bp(S.noise(0.16), 250, 2200) * np.exp(-tt(0.16) / 0.05); i = int(at * SR); x[i:i + len(c)] += c
    return S.norm(x, 0.7) * v

# ---------------- score (112 bpm) ----------------
BPM = 112; B = 60 / BPM
def oompah(t0, t1, root=46, v=0.45):
    t = t0; k = 0
    chords = [root, root + 7, root + 5, root + 7]
    while t < t1:
        bar = int(k / 4) % 4
        if k % 2 == 0: put(music, tuba(chords[bar] - 12, B * 0.9, v), t, 1, -0.2)
        else:
            for n in (chords[bar] + 12, chords[bar] + 16, chords[bar] + 19): put(music, tuba(n, B * 0.5, v * 0.25), t, 1, 0.25)
        k += 1; t += B
def melody(notes, t0, inst=xylo, v=0.35, step=B / 2, pan=0.3):
    for i, n in enumerate(notes):
        if n is not None: put(music, inst(n, v), t0 + i * step, 1, pan)

oompah(5.4, 17.2)
melody([70, 74, 77, 74, 72, 70, 72, 74, None, 77, 79, 77, 74, None, 70, None], 6.3)
melody([70, 74, 77, 82, None, 81, 77, 74], 11.2)
# 1911: the music stops dead; a thin tremolo, low strings, one timpani on "146"
put(music, tremolo(6.0, 0.035), 17.2)
for n, at, d in ((43, 18.4, 6.5), (46, 18.4, 6.5), (41, 24.6, 8.0), (45, 24.6, 8.0)): put(music, strings(n, d, 0.12), at)
# back to the light: glockenspiel and a lighter oom-pah, building
melody([82, 86, 89, 86, 84, 82, None, 89], 32.9, glock, 0.25, B / 2, -0.3)
oompah(33.4, 49.4, 46, 0.4)
melody([70, 72, 74, 77, 79, 77, 74, 72] * 2, 38.9, xylo, 0.28)
melody([74, 77, 79, 82], 45.3, xylo, 0.35, B / 4)
# near-silence before the ISO thunk, then held chord under the stack
for n in (46, 53, 58, 62): put(music, strings(n, 8.0, 0.08), 50.4)
oompah(55.6, 59.4, 46, 0.38)
for n in (46, 58, 62, 65, 70): put(music, tuba(n - 12 if n < 50 else n, 3.5, 0.3 if n < 50 else 0.12), 59.6)
melody([82, 86, 89, 94], 59.6, glock, 0.3, B / 3)

# ---------------- foley from events ----------------
for e in EV:
    t, ty, v = e['t'], e['type'], e.get('v', 1)
    if ty == 'snip': put(fol, snip(v), t, 0.9, 0.2)
    elif ty == 'tear': put(fol, tear(v), t, 0.9)
    elif ty == 'slap': put(fol, slap(v), t, 0.9, -0.1)
    elif ty == 'thunk': put(fol, slap(1.0), t, 1.2); put(fol, timpani(0.6), t, 0.7)
    elif ty == 'press': put(fol, press(v), t - 0.6, 0.9)
    elif ty == 'timpani': put(music, timpani(0.8), t, 1)
    elif ty == 'hop': put(fol, xylo(72 + int(4 * v), 0.3), t, 1, -0.2)
    elif ty == 'cough': put(fol, cough(v), t, 0.9, -0.3)
    elif ty == 'puff': put(fol, puff(v), t, 0.8, -0.3)
    elif ty in ('whoosh', 'whip'): put(fol, S.whoosh(0.4, v), t - 0.1, 0.6)
    elif ty == 'pin': put(fol, S.click(1.6, 0.5), t, 0.6, 0.3)
    elif ty == 'thumb': put(fol, glock(84, 0.2), t, 1, 0.3)
    elif ty == 'land': put(fol, slap(0.6), t, 0.7)
    elif ty == 'creak': put(fol, S.creak(v), t, 0.4)
    elif ty == 'float': put(fol, glock(89, 0.08), t, 1, 0.5)

# ---------------- narration ----------------
VO = {'v1': 0.7, 'v2': 6.3, 'v3': 13.1, 'v4': 18.6, 'v5': 25.1, 'v6': 29.0, 'v7': 33.6, 'v8': 38.9, 'v9': 45.9, 'v10': 49.0, 'v11': 53.2, 'v12': 56.4}
vmask = np.zeros(N)
for k, at in VO.items():
    x, sr = sf.read(os.path.join(HERE, 'vo', f'{k}.wav'))
    if x.ndim > 1: x = x.mean(1)
    if sr != SR:
        import soxr; x = soxr.resample(x, sr, SR)
    x = S.compress(x / (np.abs(x).max() + 1e-9) * 0.8, 0.25, 3.5)
    put(voice, x, at, 1.0)
    i0, i1 = int((at - 0.15) * SR), int((at + len(x) / SR + 0.25) * SR); vmask[max(0, i0):min(N, i1)] = 1

# ducking: music and foley dip under the voice, music's speech band dips further
from scipy.ndimage import uniform_filter1d
duck = uniform_filter1d(vmask, int(0.12 * SR))
mb = np.stack([S.bp(music[:, c], 300, 4000) for c in range(2)], 1)
music = music - mb * (1 - 10 ** (-6.5 / 20)) * duck[:, None]
music *= (1 - duck * (1 - 10 ** (-3 / 20)))[:, None]
fol *= (1 - duck * (1 - 10 ** (-3 / 20)))[:, None]

def rms(x): return np.sqrt(np.mean(x ** 2) + 1e-12)
vr = rms(voice[vmask > 0]) if vmask.any() else 0.1
mr = rms(music[music.any(1)]) if music.any() else 1
music *= (vr * 10 ** (-10 / 20)) / mr
mixw = voice + music + fol * 0.8
mixw = mixw[: int(DUR * SR)]
mixw /= max(1.0, np.abs(mixw).max() / 0.95)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', 'mix.wav'), mixw, SR)
print('mix.wav', round(len(mixw) / SR, 2), 's')
