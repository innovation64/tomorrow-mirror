"""Tune the world model on events that had resolved before the test period.

    python3 scripts/train_world_model.py --out weights/seed0 --seed 0
    python3 scripts/train_world_model.py --out /tmp/try --until 2026-04-01   # tuning run, scored on April to June

Loss is the Brier score plus cross-entropy on the Yes/No odds, so the model is trained on what it is scored on.
With --teacher, the target of a market question is a blend of its outcome and its price on the day it was asked.
"""
import argparse
import json
import os
import random
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from mirror.data import load  # noqa: E402
from mirror.world import BASE, answer_ids, encode, yes_logit  # noqa: E402


def main():
    a = argparse.ArgumentParser()
    a.add_argument("--out", required=True)
    a.add_argument("--base", default=os.environ.get("MIRROR_BASE", BASE))
    a.add_argument("--data", default="data/train.jsonl.gz")
    a.add_argument("--until", help="train on rows resolved before this date, validate on rows asked after it")
    a.add_argument("--seed", type=int, default=0)
    a.add_argument("--epochs", type=float, default=2)
    a.add_argument("--lr", type=float, default=1e-4)
    a.add_argument("--rank", type=int, default=16)
    a.add_argument("--batch", type=int, default=16)
    a.add_argument("--micro", type=int, default=8, help="rows per forward pass; lower it if memory runs out")
    a.add_argument("--market-weight", type=float, default=2.0)
    a.add_argument("--balance", action="store_true",
                   help="weigh Yes and No market questions equally; the share of Yes jumped in early 2026")
    a.add_argument("--teacher", type=float, default=0.0,
                   help="blend this share of the market's price into the training target of market questions")
    a.add_argument("--every", type=int, default=125, help="validate every this many steps")
    a.add_argument("--steps", type=int, default=0, help="stop early, for smoke tests")
    a = a.parse_args()

    import torch
    import torch.nn.functional as F
    from peft import LoraConfig, get_peft_model
    from transformers import AutoModelForCausalLM, AutoTokenizer

    torch.manual_seed(a.seed)
    rng = random.Random(a.seed)
    rows, val = load(a.data), []
    if a.until:
        val = [r for r in rows if r["asked"] >= a.until]
        rows = [r for r in rows if r["resolved"] < a.until]
        rng.shuffle(val)
        val = [r for r in val if "market" in r][:400] + [r for r in val if "market" not in r][:400]
    tok = AutoTokenizer.from_pretrained(a.base)
    model = AutoModelForCausalLM.from_pretrained(a.base, dtype=torch.bfloat16).cuda()
    model.gradient_checkpointing_enable()
    model.enable_input_require_grads()
    model = get_peft_model(model, LoraConfig(
        r=a.rank, lora_alpha=2 * a.rank, lora_dropout=0.05, task_type="CAUSAL_LM",
        target_modules=["q_proj", "k_proj", "v_proj", "o_proj", "gate_proj", "up_proj", "down_proj"]))
    model.print_trainable_parameters()
    for p in model.parameters():
        if p.requires_grad:
            p.data = p.data.float()
    yes, no = answer_ids(tok)
    pad = tok.pad_token_id
    market = [r["outcome"] for r in rows if "market" in r]
    share = sum(market) / len(market) if a.balance else 0.5

    def weight(r):
        return a.market_weight * 0.5 / (share if r["outcome"] else 1 - share) if "market" in r else 1.0

    def target(r):  # the price is a less noisy lesson than one outcome; it is never part of the input
        return (1 - a.teacher) * r["outcome"] + a.teacher * r.get("market", r["outcome"])

    data = [(encode(tok, r), target(r), weight(r)) for r in rows]
    print(f"{len(data)} training rows, {len(val)} validation rows", flush=True)

    def evaluate():
        model.eval()
        done = []
        with torch.no_grad():
            for i in range(0, len(val), 16):
                with torch.autocast("cuda", torch.bfloat16):
                    done += torch.sigmoid(yes_logit(model, [encode(tok, r) for r in val[i:i + 16]], pad, yes, no)).tolist()
        model.train()
        score = {}
        for name, keep in (("market", True), ("statistics", False)):
            s = [(p - r["outcome"]) ** 2 for p, r in zip(done, val) if ("market" in r) == keep]
            score[name] = round(sum(s) / max(1, len(s)), 4)
        return score

    total = a.steps or int(len(data) * a.epochs / a.batch)
    opt = torch.optim.AdamW([p for p in model.parameters() if p.requires_grad], lr=a.lr, weight_decay=0.01)
    sched = torch.optim.lr_scheduler.LambdaLR(
        opt, lambda s: min(1, (s + 1) / 50) * max(0.05, 1 - s / total))
    log = {"args": vars(a), "rows": len(data), "steps": total, "val": []}
    if val:
        log["val"].append([0, evaluate()])
        print("before", log["val"][-1], flush=True)
    order, step, start, recent = [], 0, time.time(), []
    model.train()
    while step < total:
        if len(order) < a.batch:
            fresh = list(range(len(data)))
            rng.shuffle(fresh)
            order += fresh
        pick, order = order[:a.batch], order[a.batch:]
        pick.sort(key=lambda i: len(data[i][0]))
        opt.zero_grad()
        for j in range(0, a.batch, a.micro):
            part = [data[i] for i in pick[j:j + a.micro]]
            y = torch.tensor([p[1] for p in part]).cuda()
            w = torch.tensor([p[2] for p in part]).cuda()
            with torch.autocast("cuda", torch.bfloat16):
                z = yes_logit(model, [p[0] for p in part], pad, yes, no)
            loss = (w * ((torch.sigmoid(z) - y) ** 2 + 0.5 * F.binary_cross_entropy_with_logits(z, y, reduction="none"))).sum()
            (loss / a.batch).backward()
            recent.append(loss.item() / len(part))
        torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
        opt.step()
        sched.step()
        step += 1
        if step % 25 == 0:
            print(f"step {step}/{total} loss {sum(recent) / len(recent):.4f} {(time.time() - start) / step:.2f}s/step", flush=True)
            recent = []
        if val and (step % a.every == 0 or step == total):
            log["val"].append([step, evaluate()])
            print("val", log["val"][-1], flush=True)
    model.save_pretrained(a.out)
    log["minutes"] = round((time.time() - start) / 60, 1)
    json.dump(log, open(os.path.join(a.out, "train_log.json"), "w"), indent=1)
    print("saved", a.out)


if __name__ == "__main__":
    main()
