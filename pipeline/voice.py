"""Records one continuous voice track per post with Kokoro, and the length of every scene in it.
The app cuts the picture to these lengths. Only published posts get a voice."""
import datetime, hashlib, json, pathlib, re, shutil, subprocess, sys, tempfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
KEEP_DAYS, MAX_POSTS = 30, 90   # older posts stay, silently. The cap keeps one build short.
MIX = 3   # raise this to record everything again after changing the sound
RATE, GAP = 24000, 0.14
OUT, INDEX = ROOT / "audio", ROOT / "audio/index.json"

def spoken(text):
    text = re.sub(r"\bO\((.+?)\)", lambda m: "O of " + m.group(1), text)
    for a, b in ((r"\blog n\b", "log en"), (r"\bn\^2\b", "n squared"), (r"\bSQL\b", "sequel"), (r"\bNoSQL\b", "no sequel"), (r"(\d+)x\b", r"\1 times")):
        text = re.sub(a, b, text)
    return text.replace("->", " to ").replace("_", " ").strip()

def tight(np, wave):
    """Cuts the silence around a line, so one scene runs into the next."""
    loud = np.flatnonzero(np.abs(wave) > 0.012)
    return wave[max(0, loud[0] - 480): loud[-1] + 1200] if len(loud) else wave

def whoosh(np, secs, peak):
    n = int(RATE * secs); noise = np.random.default_rng(7).standard_normal(n)
    kernel = np.hanning(24); soft = np.convolve(noise, kernel / kernel.sum(), "same")
    return (soft / np.abs(soft).max() * np.sin(np.linspace(0, np.pi, n)) ** 3 * peak).astype(np.float32)

def thump(np, peak):
    t = np.arange(int(RATE * 0.35)) / RATE
    return (np.sin(2 * np.pi * (55 * t + 60 * (1 - np.exp(-t * 28)) / 28)) * np.exp(-t * 11) * peak).astype(np.float32)

def main():
    cfg = json.loads((ROOT / "creators.json").read_text())
    voices = {c["id"]: c["voice"] for c in cfg["creators"]}
    index = json.loads(INDEX.read_text()) if INDEX.exists() else {}
    oldest = (datetime.date.today() - datetime.timedelta(days=KEEP_DAYS)).isoformat()
    jobs, wanted = [], set()
    for f in sorted((ROOT / "feed").glob("20*.json"), reverse=True):
        for p in json.loads(f.read_text())["posts"]:
            if p["date"] < oldest or not re.fullmatch(r"[\w-]+", p["id"]): continue
            wanted.add(p["id"])
            lines = [(t["by"], t["text"]) for t in p["thread"]] if p["type"] == "thread" else [(p["creator"], s.get("say") or "") for s in p["scenes"]]
            key = hashlib.sha256(json.dumps([MIX, [[voices[b], t] for b, t in lines]]).encode()).hexdigest()[:16]
            if index.get(p["id"], {}).get("key") != key or not (OUT / p["id"]).is_dir(): jobs.append((p["id"], key, lines))
    for gone in set(index) - wanted:
        shutil.rmtree(OUT / gone, ignore_errors=True); index.pop(gone)
    print(f"{len(jobs)} posts to record")
    if jobs:
        import numpy as np
        import soundfile as sf
        from kokoro_onnx import Kokoro
        kokoro = Kokoro(str(ROOT / "models/kokoro-v1.0.int8.onnx"), str(ROOT / "models/voices-v1.0.bin"))
    failed = 0
    for pid, key, lines in jobs[:MAX_POSTS]:
        folder = OUT / pid; shutil.rmtree(folder, ignore_errors=True); folder.mkdir(parents=True); secs, said, parts = [], [], []
        try:
            for by, text in lines:
                if text.strip():
                    v = voices[by]
                    wave, rate = kokoro.create(spoken(text), voice=v["kokoro"], speed=v["speed"], lang="en-gb" if v["kokoro"][0] == "b" else "en-us")
                    assert rate == RATE
                    wave = tight(np, np.asarray(wave, dtype=np.float32).ravel()); wave = wave * (0.8 / max(0.05, float(np.abs(wave).max())))
                else: wave = np.zeros(0, dtype=np.float32)
                length = max(len(wave) + int(GAP * RATE), int(1.0 * RATE))
                said.append(round(len(wave) / RATE, 2)); secs.append(round(length / RATE, 3))
                parts.append(np.concatenate([wave, np.zeros(length - len(wave), dtype=np.float32)]))
            mix = np.concatenate(parts); at = 0
            for i, part in enumerate(parts):   # a soft whoosh into each cut, a low thump on the first frame
                fx = thump(np, 0.35) if i == 0 else whoosh(np, 0.3, 0.07)
                start = 0 if i == 0 else max(0, at - int(0.16 * RATE)); end = min(len(mix), start + len(fx)); mix[start:end] += fx[: end - start]; at += len(part)
            with tempfile.NamedTemporaryFile(suffix=".wav") as tmp:
                sf.write(tmp.name, np.clip(mix, -1, 1), RATE)
                subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", tmp.name, "-af", "loudnorm=I=-15:TP=-1.5", "-ar", "44100", "-b:a", "80k", str(folder / "voice.mp3")], check=True)
            index[pid] = {"key": key, "secs": secs, "said": said}; print("recorded", pid, round(sum(secs), 1), "s")
        except Exception as e:   # one bad line must not silence the whole feed
            failed += 1; shutil.rmtree(folder, ignore_errors=True); index.pop(pid, None); print("FAILED", pid, e, file=sys.stderr)
        OUT.mkdir(exist_ok=True); INDEX.write_text(json.dumps(index))
    if jobs and failed == len(jobs[:MAX_POSTS]): sys.exit("No post could be recorded")

main()
