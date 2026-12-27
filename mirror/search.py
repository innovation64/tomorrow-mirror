"""Pick the news items that bear on a question, by meaning (Qwen3-Embedding-0.6B)."""
import os

MODEL = "Qwen/Qwen3-Embedding-0.6B"
TASK = "Given a question about a future event, find news that helps estimate whether it will happen"


class Search:
    def __init__(self, where=None):
        import torch
        from transformers import AutoModel, AutoTokenizer
        from .world import device
        name = os.environ.get("MIRROR_EMBED", MODEL)
        where = where or device()
        self.torch = torch
        self.tokenizer = AutoTokenizer.from_pretrained(name, padding_side="left")
        self.model = AutoModel.from_pretrained(
            name, dtype=torch.float32 if where == "cpu" else torch.float16).to(where).eval()

    def embed(self, texts, size=64):
        out = []
        for i in range(0, len(texts), size):
            batch = self.tokenizer(texts[i:i + size], padding=True, truncation=True, max_length=512,
                                   return_tensors="pt").to(self.model.device)
            with self.torch.no_grad():
                last = self.model(**batch).last_hidden_state[:, -1].float()
            out.append(self.torch.nn.functional.normalize(last, dim=1).cpu())
        return self.torch.cat(out)

    def news(self, items):
        return self.embed([f"{n['topic']}: {n['text']}" if n["topic"] else n["text"] for n in items])

    def query(self, texts):
        return self.embed([f"Instruct: {TASK}\nQuery:{t}" for t in texts])

    def relevant(self, texts, items, k=5, floor=0.5):
        """For each question, up to k items at least `floor` similar to it, the closest first."""
        if not texts or not items:
            return [[] for _ in texts]
        score = self.query(texts) @ self.news(items).T
        best = score.topk(min(k, len(items)), dim=1)
        return [[{**items[i], "match": round(s, 2)} for s, i in zip(row_s, row_i) if s >= floor]
                for row_s, row_i in zip(best.values.tolist(), best.indices.tolist())]
