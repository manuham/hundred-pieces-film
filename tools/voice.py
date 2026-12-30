"""Voice (Kokoro-82M, Apache 2.0) and word times (faster-whisper) for one episode. Runs on GitHub, see .github/workflows/voice.yml.
  voice.py EPISODE MODELDIR OUTDIR [voice]
lines.json: [{"id", "gap": pause before the line in seconds, "text": as spoken, "show": as written in the subtitles}]"""
import json, pathlib, sys
import numpy as np, soundfile as sf
from faster_whisper import WhisperModel
from kokoro_onnx import Kokoro

episode, model, out = sys.argv[1], pathlib.Path(sys.argv[2]), pathlib.Path(sys.argv[3])
voice = sys.argv[4] if len(sys.argv) > 4 else "af_heart"
out.mkdir(parents=True, exist_ok=True)
lines = json.loads((pathlib.Path(__file__).resolve().parents[1] / "episodes" / episode / "lines.json").read_text(encoding="utf8"))
kokoro = Kokoro(str(model / "kokoro-v1.0.onnx"), str(model / "voices-v1.0.bin"))
sound, t, timing, sr = [], 0.0, [], 24000
for line in lines:
    a, sr = kokoro.create(line["text"], voice=voice, speed=1.0, lang="en-us")
    loud = np.where(np.abs(a) > 0.01)[0]
    a = a[max(0, loud[0] - 600): loud[-1] + 2400]
    gap = int(line["gap"] * sr)
    sound += [np.zeros(gap, np.float32), a]
    t += gap / sr
    timing.append({"id": line["id"], "start": round(t, 3), "end": round(t + len(a) / sr, 3)})
    t += len(a) / sr
sf.write(out / "voice.wav", np.concatenate(sound), sr)
(out / "timing.json").write_text(json.dumps(timing, indent=1), encoding="utf8")
segments, _ = WhisperModel("small.en", device="cpu", compute_type="int8").transcribe(str(out / "voice.wav"), word_timestamps=True)
words = [[round(w.start, 2), round(w.end, 2), w.word.strip()] for s in segments for w in s.words]
(out / "words.json").write_text(json.dumps(words), encoding="utf8")
print(f"{len(lines)} lines, {t:.1f} s, {len(words)} words")
