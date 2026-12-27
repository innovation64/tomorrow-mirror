"""Record the world model's probability for every question in a file.

    python3 scripts/predict.py data/test.jsonl.gz results/world_seed0.json --adapter weights/seed0
    python3 scripts/predict.py data/test.jsonl.gz results/base.json                     # untuned model
    python3 scripts/predict.py data/test.jsonl.gz results/nonews.json --adapter ... --no-news
"""
import argparse
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from mirror.data import load  # noqa: E402
from mirror.world import WorldModel  # noqa: E402


def main():
    a = argparse.ArgumentParser()
    a.add_argument("source")
    a.add_argument("out")
    a.add_argument("--adapter")
    a.add_argument("--no-news", action="store_true")
    a = a.parse_args()
    rows = load(a.source)
    if a.no_news:
        rows = [{**r, "news": []} for r in rows]
    order = sorted(range(len(rows)), key=lambda i: len(rows[i]["background"]) + len(rows[i]["criteria"]))
    found = WorldModel(a.adapter).probabilities([rows[i] for i in order], batch_size=16)
    os.makedirs(os.path.dirname(a.out) or ".", exist_ok=True)
    with open(a.out, "w") as f:
        json.dump({rows[i]["id"]: round(p, 4) for i, p in zip(order, found)}, f, indent=0)
    print(len(found), "forecasts saved to", a.out)


if __name__ == "__main__":
    main()
