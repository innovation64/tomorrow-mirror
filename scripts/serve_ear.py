"""Turns what a visitor says into text for the live demo.

    python scripts/serve_ear.py --model Qwen3-ASR-1.7B-hf --port 8791

POST a mono 16-bit WAV at 16 kHz, at most 20 seconds; the answer is {"text": "..."}. Nothing is kept.
"""
import argparse
import http.server
import io
import json
import re
import threading
import wave

import numpy as np

LIMIT = 20 * 32000 + 1000


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--model", required=True)
    p.add_argument("--port", type=int, default=8791)
    p.add_argument("--device", default="cuda:0", help='"cpu" leaves the card to the language model')
    p.add_argument("--threads", type=int, default=16, help="processor threads when --device is cpu")
    a = p.parse_args()

    import torch
    from transformers import AutoProcessor, Qwen3ASRForConditionalGeneration
    processor = AutoProcessor.from_pretrained(a.model)
    model, lock = Qwen3ASRForConditionalGeneration.from_pretrained(a.model, dtype=torch.bfloat16, device_map=a.device).eval(), threading.Lock()
    if a.device == "cpu":  # lay the weights out once instead of at every step
        from torch.utils.mkldnn import MkldnnLinear

        class Packed(torch.nn.Module):
            def __init__(self, layer):
                super().__init__()
                self.weight, self.packed = layer.weight, MkldnnLinear(layer, torch.bfloat16)

            def forward(self, x):
                return self.packed(x)

        for part in list(model.modules()):
            for name, layer in list(part.named_children()):
                if type(layer) is torch.nn.Linear:
                    setattr(part, name, Packed(layer))

    def hear(sound, lang):
        x = processor.apply_transcription_request(audio=[sound], language=[lang] if lang else None).to(model.device, model.dtype)
        if a.device == "cpu":
            torch.set_num_threads(a.threads)  # counts for the calling thread only, and each request has its own
        with lock, torch.inference_mode():
            y = model.generate(**x, max_new_tokens=200, do_sample=False)
        text = processor.decode(y[:, x["input_ids"].shape[1]:], return_format="transcription_only")[0].strip()
        return text if re.search(r"\w", text) else ""

    class Ear(http.server.BaseHTTPRequestHandler):
        def do_POST(self):
            try:
                size = int(self.headers.get("Content-Length", 0))
                if not 0 < size <= LIMIT:
                    raise ValueError
                with wave.open(io.BytesIO(self.rfile.read(size))) as f:
                    if f.getparams()[:3] != (1, 2, 16000) or f.getnframes() < 1600:
                        raise ValueError
                    sound = np.frombuffer(f.readframes(f.getnframes()), "<i2").astype(np.float32) / 32768
            except (ValueError, EOFError, wave.Error):
                return self.send_error(400)
            out = json.dumps({"text": hear(sound, {"/zh": "zh", "/en": "en"}.get(self.path))}, ensure_ascii=False).encode()
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(out)))
            self.end_headers()
            self.wfile.write(out)

        def log_message(self, *args):
            pass

    hear(np.zeros(16000, np.float32), None)  # the first one is slow
    print("ready", flush=True)
    http.server.ThreadingHTTPServer(("127.0.0.1", a.port), Ear).serve_forever()


if __name__ == "__main__":
    main()
