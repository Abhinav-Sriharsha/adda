"""Quiet music beds and cut sounds, made from plain math so there is nothing to license."""
import numpy as np

RATE = 24000
NOTE = lambda semitones: 110.0 * 2 ** (semitones / 12)   # 0 is A2
# bpm, chords as semitones from A2, which beats get a kick, hat spacing in beats, tone, level, cut sound
MOOD = {
    "teja":        (132, [[0, 7, 12], [-4, 3, 8], [-2, 5, 10], [-2, 5, 10]], [0, 1, 2, 3], 0.5, "pluck", 1.0, "whoosh"),
    "priya":       (72,  [[-12, -5, 3], [-12, -4, 3], [-14, -5, 2], [-12, -5, 3]], [0], 0, "pad", 0.9, "thud"),
    "interviewer": (60,  [[-12], [-12], [-12], [-11]], [], 1, "tick", 0.7, "tick"),
    "boardroom":   (92,  [[-2, 5, 14], [3, 7, 10], [-4, 3, 12], [1, 5, 8]], [0, 2.5], 1, "pluck", 0.8, "tock"),
    "hood":        (64,  [[-12, 0, 7], [-9, 0, 3], [-14, -2, 5], [-9, 0, 3]], [], 0, "pad", 1.0, "deep"),
    "larry":       (84,  [[-5, 2, 7], [0, 4, 7], [-3, 2, 5], [-5, 2, 7]], [0, 2], 0, "keys", 0.8, "click"),
    "intern":      (118, [[3, 7, 10], [-2, 2, 5], [0, 3, 7], [-4, 0, 3]], [0, 2], 0.5, "keys", 0.8, "pop"),
    "rhea":        (110, [[-12, 0], [-12, 0], [-9, 3], [-11, 1]], [0, 1.5, 2], 0.25, "bass", 0.9, "glitch"),
    "big-o-bhai":  (140, [[0, 4, 7], [5, 9, 12], [7, 11, 14], [0, 4, 7]], [0, 0.75, 1.5, 2, 2.75, 3], 0.5, "drums", 1.0, "whoosh"),
    "bill-shock":  (100, [[-9, -2, 3], [-9, -2, 3], [-4, 1, 8], [-2, 2, 5]], [0, 2], 0.5, "pizz", 0.8, "ding"),
}
rng = np.random.default_rng(3)
t_ = lambda s: np.arange(int(RATE * s)) / RATE
def soften(x, n):
    k = np.hanning(n + 2)[1:-1]; return np.convolve(x, k / k.sum(), "same")
def kick(): t = t_(0.28); return np.sin(2 * np.pi * (48 * t + 70 * (1 - np.exp(-t * 30)) / 30)) * np.exp(-t * 13)
def hat(): t = t_(0.05); n = rng.standard_normal(len(t)); return (n - soften(n, 6)) * np.exp(-t * 90) * 0.3
def tone(freq, secs, kind):
    t = t_(secs)
    if kind == "pad":
        w = sum(np.sin(2 * np.pi * freq * d * t + i) for i, d in enumerate((1, 1.003, 0.997, 2.001))) / 4
        return w * np.minimum(1, t / 0.6) * np.minimum(1, (secs - t) / 0.6)
    if kind == "bass": return np.tanh(2 * np.sin(2 * np.pi * freq * t)) * np.exp(-t * 5) * np.minimum(1, t / 0.004)
    fade = {"pluck": 7, "keys": 3.2, "pizz": 13, "drums": 9}.get(kind, 7)
    w = np.sin(2 * np.pi * freq * t) + 0.35 * np.sin(4 * np.pi * freq * t) * np.exp(-t * 4) + 0.12 * np.sin(6 * np.pi * freq * t) * np.exp(-t * 9)
    return w * np.exp(-t * fade) * np.minimum(1, t / 0.004)
def put(track, sound, at, gain):
    a = int(at * RATE)
    if a < len(track): n = min(len(sound), len(track) - a); track[a:a + n] += sound[:n] * gain

def bed(who, secs):
    bpm, chords, kicks, hats, kind, level, _ = MOOD.get(who, MOOD["intern"])
    out, beat = np.zeros(int(secs * RATE)), 60 / bpm
    for bar in range(int(secs / (beat * 4)) + 1):
        at, chord = bar * beat * 4, chords[bar % len(chords)]
        if kind == "tick":
            for b in range(4): put(out, tone(NOTE(24 if b == 0 else 19), 0.06, "pizz"), at + b * beat, 0.35)
            put(out, tone(NOTE(chord[0]), beat * 4, "pad"), at, 0.45); continue
        if kind == "pad":
            for n in chord: put(out, tone(NOTE(n), beat * 4 + 0.5, "pad"), at, 0.4)
        elif kind == "bass":
            for s in (0, .75, 1.5, 2.5, 3.25): put(out, tone(NOTE(chord[0] if s != 2.5 else chord[-1]), 0.3, "bass"), at + s * beat, 0.4)
        else:
            order = [0, 1, 2, 1, 2, 0, 1, 2] if len(chord) > 2 else [0] * 8
            for s, i in enumerate(order): put(out, tone(NOTE(chord[i] + 12), 0.6, kind), at + s * beat / 2, 0.26)
            put(out, tone(NOTE(chord[0] - 12), beat * 1.8, "keys"), at, 0.4)
        for k in kicks: put(out, kick(), at + k * beat, 0.55)
        for h in np.arange(0, 4, hats) if hats else []: put(out, hat(), at + h * beat, 0.5 if h % 1 else 0.3)
    peak = np.abs(out).max()
    return (out / peak * level if peak else out).astype(np.float32)

def cut(who):
    kind = MOOD.get(who, MOOD["intern"])[6]
    if kind == "thud": t = t_(0.4); return np.sin(2 * np.pi * 52 * t) * np.exp(-t * 11) * 0.22
    if kind == "deep": t = t_(0.7); return np.sin(2 * np.pi * (90 * t - 45 * t ** 2)) * np.sin(np.pi * t / 0.7) * 0.12
    if kind == "tick": return tone(NOTE(31), 0.05, "pizz") * 0.14
    if kind == "tock": return tone(NOTE(19), 0.12, "pizz") * 0.2
    if kind == "pop": t = t_(0.09); return np.sin(2 * np.pi * (380 * t + 2600 * t ** 2)) * np.exp(-t * 30) * 0.16
    if kind == "ding": return tone(NOTE(43), 0.5, "keys") * 0.09
    if kind == "click": n = rng.standard_normal(int(RATE * 0.03)); return soften(n, 4) * np.exp(-t_(0.03) * 150) * 0.3
    if kind == "glitch": n = np.repeat(rng.uniform(-1, 1, 40), 60); return n * np.linspace(1, 0, len(n)) * 0.07
    n = soften(rng.standard_normal(int(RATE * 0.3)), 24); return n / np.abs(n).max() * np.sin(np.linspace(0, np.pi, len(n))) ** 3 * 0.08
