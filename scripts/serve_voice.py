"""The voice of the keeper of the mirror.

    python3 scripts/serve_voice.py --model Qwen3-TTS-12Hz-1.7B-Base [--port 8790]        # reads out whatever the page asks for
    python3 scripts/serve_voice.py --model ... --lines lines.json --out docs/voice       # records a list of lines for the page

docs/voice/keeper.wav is what she sounds like. It belongs to nobody: Qwen3-TTS VoiceDesign made it from the description
in VOICE. Here Qwen3-TTS Base takes only the sound of the voice from it, so that she stays the same person
in every line and in both languages. Needs the packages faster-qwen3-tts and soundfile and a GPU with 6 GB free.
"""
import argparse
import http.server
import io
import json
import pathlib
import re
import threading

import numpy as np
import soundfile as sf

VOICE = "三十出头的女性，声音沉静醇厚，中低音，吐字清楚，说话慢而笃定，带一点神秘感，但很有人情味。"
KEEPER = pathlib.Path(__file__).parent.parent / "docs/voice/keeper.wav"


def key(text):
    """The name of a recorded line, the same as nameOf in docs/app.js (64-bit FNV-1a)."""
    h = 0xcbf29ce484222325
    for b in text.encode():
        h = (h ^ b) * 0x100000001b3 % 2 ** 64
    return f"{h:016x}"


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--model", required=True)
    p.add_argument("--keeper", default=str(KEEPER))
    p.add_argument("--port", type=int, default=8790)
    p.add_argument("--lines", help="a JSON list of texts")
    p.add_argument("--out")
    a = p.parse_args()

    import torch
    try:  # some builds of torch pick Triton kernels that do not start on every machine
        import torch.backends.python_native
        torch.backends.python_native.triton.disable()
    except (ImportError, AttributeError):
        pass
    from faster_qwen3_tts import FasterQwen3TTS
    model, lock = FasterQwen3TTS.from_pretrained(a.model, device="cuda:0"), threading.Lock()

    def say(text):
        """An MP3 of the text, one sentence at a time so that the voice does not wander."""
        parts, rate = [], 24000
        with lock:
            for s in re.findall(r".+?(?:[。！？!?…]+[”」’]*|\.(?=\s|$)|$)", text.strip(), re.S):
                if not re.search(r"\w", s):
                    continue
                torch.manual_seed(11)
                w, rate = model.generate_voice_clone(text=s.strip(), language="chinese" if re.search("[\u4e00-\u9fff]", s) else "english",
                                                     ref_audio=a.keeper, ref_text="", xvec_only=True, temperature=0.5, top_k=20, repetition_penalty=1.05,
                                                     max_new_tokens=30 + (6 if re.search("[\u4e00-\u9fff]", s) else 2) * len(s))  # 12.5 a second; short words sometimes never end
                w = np.asarray(w[0] if isinstance(w, (list, tuple)) else w, dtype=np.float32).squeeze()
                loud = np.flatnonzero(np.abs(w) > 0.01)
                if len(loud):
                    parts += [w[max(0, loud[0] - rate // 20):loud[-1] + rate // 8], np.zeros(rate // 6, np.float32)]
        w = np.concatenate(parts[:-1])
        w *= min(0.1 / np.sqrt(np.mean(w[np.abs(w) > 0.01] ** 2)), 0.97 / np.abs(w).max())
        out = io.BytesIO()
        sf.write(out, w, rate, format="MP3", subtype="MPEG_LAYER_III")
        return out.getvalue()

    if a.lines:
        out = pathlib.Path(a.out)
        out.mkdir(parents=True, exist_ok=True)
        for text in json.load(open(a.lines, encoding="utf-8")):
            f = out / f"{key(text)}.mp3"
            if not f.exists():
                f.write_bytes(say(text))
                print(f.stem, text, flush=True)
        return

    class Voice(http.server.BaseHTTPRequestHandler):
        def do_POST(self):
            text = self.rfile.read(min(int(self.headers.get("Content-Length", 0)), 4000)).decode("utf-8", "ignore")
            try:
                sound = say(text)
            except ValueError:  # nothing in it to say
                return self.send_error(400)
            self.send_response(200)
            self.send_header("Content-Type", "audio/mpeg")
            self.send_header("Content-Length", str(len(sound)))
            self.end_headers()
            self.wfile.write(sound)

        def log_message(self, *args):
            pass

    say("你来了。")  # the first line is slow
    print("ready", flush=True)
    http.server.ThreadingHTTPServer(("127.0.0.1", a.port), Voice).serve_forever()


if __name__ == "__main__":
    main()
