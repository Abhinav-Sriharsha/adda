"""Records one continuous voice track per post with Kokoro, and the length of every scene in it.
The app cuts the picture to these lengths. Only published posts get a voice."""
import datetime, hashlib, json, pathlib, re, shutil, subprocess, sys, tempfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
KEEP_DAYS, MAX_POSTS = 30, 90   # older posts stay, silently. The cap keeps one build short.
MIX = 6   # raise this to record everything again after changing the sound
LEAD, BEAT, TAIL, STAGE = 0.9, 0.34, 1.0, 2.5   # seconds: hook alone first, a breath after every line, a rest at the end
RATE, MUSIC = 24000, 0.085   # the music sits well under the voice
OUT, INDEX = ROOT / "audio", ROOT / "audio/index.json"

def spoken(text):
    text = re.sub(r"\bO\((.+?)\)", lambda m: "O of " + m.group(1), text)
    for a, b in ((r"\blog n\b", "log en"), (r"\bn\^2\b", "n squared"), (r"\bPostgreSQL\b", "Postgres"), (r"\bMySQL\b", "my sequel"), (r"\bSQL\b", "sequel"),
                 (r"(?i)\bidempotent\b", "eye dem potent"), (r"(?i)\bidempotency\b", "eye dem potency"), (r"(?i)\basync\b", "asynchronous"), (r"(?i)\bamortized\b", "ammer tized"),
                 (r"\b([1-5])0([1-9])\b(?![,.]\d)", r"\1 oh \2"), (r"\b(\d):0([1-9])\b", r"\1 oh \2"), (r"\b(\d+):(\d\d)\b", r"\1 \2"), (r"\bNoSQL\b", "no sequel"), (r"(\d+)x\b", r"\1 times")):
        text = re.sub(a, b, text)
    return text.replace("->", " to ").replace("_", " ").strip()

def say(np, kokoro, lines, voices, lang_of):
    """Speaks consecutive lines by one creator in one breath. Returns audio, and per line: start, end, word starts."""
    v = voices[lines[0][0]]; mixin = v["kokoro"] if isinstance(v["kokoro"], dict) else {v["kokoro"]: 1}
    style = sum(kokoro.get_voice_style(n) * w for n, w in mixin.items()) / sum(mixin.values())
    lang = "en-gb" if next(iter(mixin))[0] == "b" else "en-us"
    sounds = [kokoro.tokenizer.phonemize(spoken(t), lang).strip() for _, t, _ in lines]
    # Only sounds the model knows are timed, so count positions in those
    sounds = [kokoro.tokenizer.known(x) for x in sounds]
    wave, rate, times = kokoro.create_timed(" ".join(sounds), style.astype(np.float32), speed=v["speed"], is_phonemes=True, continuous=True, sentence_pause=0.24, clause_pause=0.08)
    assert rate == RATE and len(times) == len(" ".join(sounds)), (len(times), len(" ".join(sounds)))
    out, at = [], 0
    for (_, text, _), snd in zip(lines, sounds):
        spans, start = [], None
        for i, ch in enumerate(snd + " "):
            if ch != " " and start is None: start = at + i
            if ch == " " and start is not None: spans.append((times[start].start, times[at + i - 1].end)); start = None
        words = len(text.split())
        # The voice may join or split words ("of the", "480"), so spread the words over what was heard
        begin, end = spans[0][0], spans[-1][1]
        starts = [spans[min(len(spans) - 1, round(k * len(spans) / words))][0] for k in range(words)] if len(spans) >= words * 0.8 else [begin + (end - begin) * k / words for k in range(words)]
        out.append((begin, end, starts)); at += len(snd) + 1
    return np.asarray(wave, dtype=np.float32).ravel(), out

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
            lines = [(t["by"], t["text"], t.get("pause", 0)) for t in p["thread"]] if p["type"] == "thread" else [(p["creator"], s.get("say") or "", s.get("pause", 0)) for s in p["scenes"]]
            key = hashlib.sha256(json.dumps([MIX, [[b, voices[b], t, z] for b, t, z in lines]]).encode()).hexdigest()[:16]
            if index.get(p["id"], {}).get("key") != key or not (OUT / p["id"]).is_dir(): jobs.append((p["id"], key, lines))
    for gone in set(index) - wanted:
        shutil.rmtree(OUT / gone, ignore_errors=True); index.pop(gone)
    print(f"{len(jobs)} posts to record")
    if jobs:
        import numpy as np
        import soundfile as sf
        import music
        from kokoro_onnx import Kokoro
        kokoro = Kokoro(str(ROOT / "models/kokoro-timed.onnx"), str(ROOT / "models/voices-v1.0.bin"))
    failed = 0
    for pid, key, lines in jobs[:MAX_POSTS]:
        folder = OUT / pid; shutil.rmtree(folder, ignore_errors=True); folder.mkdir(parents=True)
        try:
            chat = len({b for b, _, _ in lines}) > 1
            tracks, marks, at, i = [np.zeros(int(LEAD * RATE), dtype=np.float32)], [], LEAD, 0
            while i < len(lines):
                j = i
                while j < len(lines) and lines[j][0] == lines[i][0] and lines[j][1].strip(): j += 1
                if j == i:   # a silent scene
                    tracks.append(np.zeros(int(1.3 * RATE), dtype=np.float32)); marks.append((at, at, [])); at += 1.3; i += 1; continue
                wave, spans = say(np, kokoro, lines[i:j], voices, None)
                pieces, clock = [], at
                for n, (a, b, ws) in enumerate(spans):   # cut in the quiet between lines, and hold a beat where the script asks
                    left = max(0.0, a - 0.04) if n == 0 else (spans[n - 1][1] + a) / 2
                    right = b + 0.1 if n == len(spans) - 1 else (b + spans[n + 1][0]) / 2
                    piece = wave[int(left * RATE): int(right * RATE)]; hold = min(1.5, max(0.0, float(lines[i + n][2] or 0))) + BEAT
                    if not chat: hold = max(hold, STAGE - (right - left))   # never whip a picture away before it can be read
                    pieces += [piece, np.zeros(int(hold * RATE), dtype=np.float32)]
                    marks.append((clock + a - left, clock + b - left, [clock + w - left for w in ws])); clock += len(piece) / RATE + int(hold * RATE) / RATE
                wave = np.concatenate(pieces); wave = wave * (0.8 / max(0.05, float(np.abs(wave).max())))
                tracks.append(wave); at += len(wave) / RATE; i = j
            tracks.append(np.zeros(int(TAIL * RATE), dtype=np.float32)); voice = np.concatenate(tracks); total = len(voice) / RATE
            cuts = [0.0] + [max(0.0, m[0] - 0.2) for m in marks[1:]]
            secs = [round(b - a, 3) for a, b in zip(cuts, cuts[1:] + [total])]
            said = [round(m[1] - c, 2) for m, c in zip(marks, cuts)]
            words = [[round(w - c, 2) for w in m[2]] for m, c in zip(marks, cuts)]
            owner = lines[0][0]
            # Duck the music while someone speaks
            level = np.convolve(np.abs(voice), np.ones(2400) / 2400, "same"); duck = 1 - 0.45 * np.clip(level / 0.06, 0, 1)
            under = np.zeros(len(voice), dtype=np.float32); song = music.bed(owner, total)[: len(voice)]; under[: len(song)] = song
            mix = voice + under * MUSIC * duck.astype(np.float32)
            for k, c in enumerate(cuts[1:], 1): 
                fx = np.asarray(music.cut(lines[k][0]), dtype=np.float32); start = max(0, int((c - 0.04) * RATE)); end = min(len(mix), start + len(fx)); mix[start:end] += fx[: end - start]
            with tempfile.NamedTemporaryFile(suffix=".wav") as tmp:
                sf.write(tmp.name, np.clip(mix, -1, 1), RATE)
                subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", tmp.name, "-af", "loudnorm=I=-15:TP=-1.5", "-ar", "44100", "-b:a", "80k", str(folder / "voice.mp3")], check=True)
            index[pid] = {"key": key, "secs": secs, "said": said, "words": words}; print("recorded", pid, round(sum(secs), 1), "s")
        except Exception as e:   # one bad line must not silence the whole feed
            failed += 1; shutil.rmtree(folder, ignore_errors=True); index.pop(pid, None); print("FAILED", pid, e, file=sys.stderr)
        OUT.mkdir(exist_ok=True); INDEX.write_text(json.dumps(index))
    if jobs and failed == len(jobs[:MAX_POSTS]): sys.exit("No post could be recorded")

main()
