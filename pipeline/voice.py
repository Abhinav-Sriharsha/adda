"""Records the voice line of every scene with Kokoro. Only published posts get a voice."""
import datetime, hashlib, json, pathlib, re, shutil, subprocess, sys, tempfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
KEEP_DAYS, MAX_POSTS = 30, 90   # older posts stay, silently. The cap keeps one build short.
OUT, INDEX = ROOT / "audio", ROOT / "audio/index.json"

def spoken(text):
    text = re.sub(r"\bO\((.+?)\)", lambda m: "O of " + m.group(1), text)
    for a, b in ((r"\blog n\b", "log en"), (r"\bn\^2\b", "n squared"), (r"\bSQL\b", "sequel"), (r"\bNoSQL\b", "no sequel"), (r"(\d+)x\b", r"\1 times")):
        text = re.sub(a, b, text)
    return text.replace("->", " to ").replace("_", " ").strip()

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
            key = hashlib.sha256(json.dumps([[voices[b], t] for b, t in lines]).encode()).hexdigest()[:16]
            if index.get(p["id"], {}).get("key") != key or not (OUT / p["id"]).is_dir(): jobs.append((p["id"], key, lines))
    for gone in set(index) - wanted:
        shutil.rmtree(OUT / gone, ignore_errors=True); index.pop(gone)
    print(f"{len(jobs)} posts to record")
    if jobs:
        import soundfile as sf
        from kokoro_onnx import Kokoro
        kokoro = Kokoro(str(ROOT / "models/kokoro-v1.0.int8.onnx"), str(ROOT / "models/voices-v1.0.bin"))
    failed = 0
    for pid, key, lines in jobs[:MAX_POSTS]:
        folder = OUT / pid; shutil.rmtree(folder, ignore_errors=True); folder.mkdir(parents=True); secs = []
        try:
            for i, (by, text) in enumerate(lines):
                if not text.strip(): secs.append(0); continue
                v = voices[by]
                wave, rate = kokoro.create(spoken(text), voice=v["kokoro"], speed=v["speed"], lang="en-gb" if v["kokoro"][0] == "b" else "en-us")
                with tempfile.NamedTemporaryFile(suffix=".wav") as tmp:
                    sf.write(tmp.name, wave, rate)
                    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", tmp.name, "-af", "loudnorm=I=-16:TP=-1.5", "-ar", "44100", "-b:a", "64k", str(folder / f"{i}.mp3")], check=True)
                secs.append(round(len(wave) / rate, 2))
            index[pid] = {"key": key, "secs": secs}; print("recorded", pid, sum(secs), "s")
        except Exception as e:   # one bad line must not silence the whole feed
            failed += 1; shutil.rmtree(folder, ignore_errors=True); index.pop(pid, None); print("FAILED", pid, e, file=sys.stderr)
        OUT.mkdir(exist_ok=True); INDEX.write_text(json.dumps(index))
    if jobs and failed == len(jobs[:MAX_POSTS]): sys.exit("No post could be recorded")

main()
