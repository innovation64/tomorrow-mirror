"""Score every forecaster on the test questions and write the results table.

    python3 scripts/evaluate.py          # reads data/test.jsonl.gz and results/, writes results/summary.json

Market questions only: they have a price to compare with, and the role agents answered only those.
"""
import collections
import json
import os
import statistics
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
from mirror.crowd import brier, interval, replay  # noqa: E402
from mirror.data import kind, load  # noqa: E402

SEEDS = (0, 1, 2)


def read(name):
    with open(os.path.join(ROOT, "results", name)) as f:
        return json.load(f)


def main():
    rows = load(os.path.join(ROOT, "data/test.jsonl.gz"))
    train = load(os.path.join(ROOT, "data/train.jsonl.gz"))
    market = [q for q in rows if "market" in q]
    stats = [q for q in rows if "market" not in q]
    world = {s: read(f"world_seed{s}.json") for s in SEEDS}
    dark = {s: read(f"nonews_seed{s}.json") for s in SEEDS}
    base = read("base.json")
    with open(os.path.join(ROOT, "results/roles.jsonl")) as f:
        roles = {r["id"]: r["roles"] for r in map(json.loads, f)}
    names = list(next(iter(roles.values())))

    def score(p, qs):
        return sum(brier(p[q["id"]], q["outcome"]) for q in qs) / len(qs)

    def rate(qs):
        return sum(q["outcome"] for q in qs) / len(qs)

    def same(value, qs):
        return {q["id"]: value for q in qs}

    second = {n: {q["id"]: roles[q["id"]][n]["second"]["probability"] for q in market} for n in names}
    first = {n: {q["id"]: roles[q["id"]][n]["first"]["probability"] for q in market} for n in names}
    crowds = {s: replay(market, {"world model": world[s], **second}) for s in SEEDS}
    agents_only = replay(market, second)
    price = {q["id"]: q["market"] for q in market}
    half = same(0.5, market)
    past = same(rate([q for q in train if "market" in q]), market)

    def column(rs, key):
        return {r["id"]: r[key] for r in rs}

    def seeds(maps, qs):
        each = [score(m, qs) for m in maps]
        return {"brier": statistics.mean(each), "seeds": [round(x, 4) for x in each]}

    table = {
        "always 50%": {"brier": score(half, market)},
        "past yes rate": {"brier": score(past, market)},
        "untuned base model": {"brier": score(base, market)},
        "world model": seeds(world.values(), market),
        "world model, no news": seeds(dark.values(), market),
        **{f"{n}, round 1": {"brier": score(first[n], market)} for n in names},
        **{f"{n}, round 2": {"brier": score(second[n], market)} for n in names},
        "agents, equal weights": {"brier": score(column(agents_only, "equal"), market)},
        "crowd, equal weights": seeds([column(c, "equal") for c in crowds.values()], market),
        "crowd": seeds([column(c, "crowd") for c in crowds.values()], market),
        "market price": {"brier": score(price, market)},
    }
    mean = {q["id"]: statistics.mean(brier(world[s][q["id"]], q["outcome"]) for s in SEEDS) for q in market}
    by = {s: column(crowds[s], "crowd") for s in SEEDS}
    crowd = {q["id"]: statistics.mean(brier(by[s][q["id"]], q["outcome"]) for s in SEEDS) for q in market}
    dates = [q["asked"] for q in market]

    def versus(a, b):
        d, low, high = interval([(a[q["id"]], b[q["id"]]) for q in market], dates)
        return {"difference": round(d, 4), "low": round(low, 4), "high": round(high, 4)}

    def losses(p):
        return {q["id"]: brier(p[q["id"]], q["outcome"]) for q in market}

    nonews = {q["id"]: statistics.mean(brier(dark[s][q["id"]], q["outcome"]) for s in SEEDS) for q in market}
    even = {s: column(crowds[s], "equal") for s in SEEDS}
    equal = {q["id"]: statistics.mean(brier(even[s][q["id"]], q["outcome"]) for s in SEEDS) for q in market}
    compare = {
        "world model - untuned base": versus(mean, losses(base)),
        "world model - always 50%": versus(mean, losses(half)),
        "world model - past yes rate": versus(mean, losses(past)),
        "world model - without news": versus(mean, nonews),
        "crowd - world model": versus(crowd, mean),
        "crowd - equal weights": versus(crowd, equal),
        "crowd - always 50%": versus(crowd, losses(half)),
        "crowd - market price": versus(crowd, losses(price)),
    }
    covered = [q for q in market if q["news"]]
    usual = rate([q for q in train if "market" not in q])
    by_kind = {k: rate([q for q in train if "market" not in q and kind(q) == k])
               for k in {kind(q) for q in train if "market" not in q}}
    usual_kind = {q["id"]: by_kind.get(kind(q), usual) for q in stats}  # shop prices never appear in training
    ours = [statistics.mean(brier(world[s][q["id"]], q["outcome"]) for s in SEEDS) for q in stats]

    def ahead(other):
        d = interval([(o, brier(other[q["id"]], q["outcome"])) for o, q in zip(ours, stats)], [q["asked"] for q in stats])
        return dict(zip(("difference", "low", "high"), (round(x, 4) for x in d)))

    news_gap = [round(x, 4) for x in interval([(mean[q["id"]], nonews[q["id"]]) for q in covered],
                                              [q["asked"] for q in covered])]
    out = {
        "questions": len(market), "asked": [min(dates), max(dates)], "dates": len(set(dates)),
        "yes_rate": round(rate(market), 3), "with_news": len(covered),
        "failed_agent_answers": sum(bool(a[k].get("failed")) for r in roles.values() for a in r.values() for k in a),
        "market_questions": {k: {**v, "brier": round(v["brier"], 4)} for k, v in table.items()},
        "differences": compare,
        "with news, on questions that have news": dict(zip(("difference", "low", "high"), news_gap)),
        "statistics_questions": {
            "questions": len(stats), "always 50%": 0.25,
            "past yes rate": round(score(same(usual, stats), stats), 4),
            "past yes rate, same kind": round(score(usual_kind, stats), 4),
            "untuned base model": round(score(base, stats), 4),
            "world model": seeds(world.values(), stats),
            "world model - past yes rate": ahead(same(usual, stats)),
            "world model - past yes rate, same kind": ahead(usual_kind)},
        "by_source": {s: {"questions": n, "world model": round(statistics.mean(
            score(world[k], [q for q in market if q["source"] == s]) for k in SEEDS), 4), "market price": round(
            score(price, [q for q in market if q["source"] == s]), 4)}
            for s, n in collections.Counter(q["source"] for q in market).items()},
    }
    with open(os.path.join(ROOT, "results/summary.json"), "w") as f:
        json.dump(out, f, indent=1)
    print(json.dumps(out, indent=1))


if __name__ == "__main__":
    main()
