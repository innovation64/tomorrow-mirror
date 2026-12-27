"""The world model: a small language model tuned on resolved events.

It reads a situation as of a date and returns the probability that the event happens, taken directly
from the model's odds between the words Yes and No.
"""
import os

from .agents import Forecast
from .prompts import world_model_messages

BASE = "Qwen/Qwen3.8-27B"


def device():
    import torch
    if torch.cuda.is_available():
        return "cuda"
    return "mps" if torch.backends.mps.is_available() else "cpu"


def encode(tokenizer, q, limit=1024):
    text = tokenizer.apply_chat_template(world_model_messages(q), tokenize=False,
                                         add_generation_prompt=True, enable_thinking=False)
    ids = tokenizer(text, add_special_tokens=False)["input_ids"]
    if len(ids) > limit:  # keep the start (date, question) and the end (the instruction to answer)
        ids = ids[:limit - 64] + ids[-64:]
    return ids


def answer_ids(tokenizer):
    yes, no = (tokenizer.encode(w, add_special_tokens=False) for w in ("Yes", "No"))
    assert len(yes) == len(no) == 1
    return yes[0], no[0]


def yes_logit(model, batch, pad, yes, no):
    """Log-odds of Yes over No at the last position of each left-padded row."""
    import torch
    n = max(map(len, batch))
    ids = torch.tensor([[pad] * (n - len(b)) + b for b in batch], device=model.device)
    mask = torch.tensor([[0] * (n - len(b)) + [1] * len(b) for b in batch], device=model.device)
    out = model(input_ids=ids, attention_mask=mask, logits_to_keep=1).logits[:, -1].float()
    return out[:, yes] - out[:, no]


class WorldModel:
    name = "world model"

    def __init__(self, adapter=None, base=None, where=None):
        import torch
        from transformers import AutoModelForCausalLM, AutoTokenizer
        base = base or os.environ.get("MIRROR_BASE", BASE)
        where = where or device()
        self.tokenizer = AutoTokenizer.from_pretrained(base)
        kind = torch.bfloat16 if where != "cpu" else torch.float32
        self.model = AutoModelForCausalLM.from_pretrained(base, dtype=kind).to(where)
        if adapter:
            from peft import PeftModel
            self.model = PeftModel.from_pretrained(self.model, adapter)
        self.model.eval()
        self.yes, self.no = answer_ids(self.tokenizer)
        self.pad = self.tokenizer.pad_token_id

    def probabilities(self, questions, batch_size=8):
        import torch
        out = []
        for i in range(0, len(questions), batch_size):
            batch = [encode(self.tokenizer, q) for q in questions[i:i + batch_size]]
            with torch.no_grad():
                out += torch.sigmoid(yes_logit(self.model, batch, self.pad, self.yes, self.no)).tolist()
        return out

    def forecast(self, question, news):
        p = self.probabilities([{**question, "news": news}])[0]
        return Forecast(p, "learned from resolved events")
