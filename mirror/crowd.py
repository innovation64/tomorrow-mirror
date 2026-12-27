"""Combine forecasters. Weights and corrections use only questions already resolved at that moment."""
import math


def brier(p, outcome):
    return (p - outcome) ** 2


def replay(questions, forecasts, rate=1.0):
    """Walk through the questions in time order.

    forecasts: {member: {question id: probability}}. Returns one row per question with each member's weight at
    that moment and the crowd's probability. A member's weight falls with its past Brier score.
    """
    rows, members = [], list(forecasts)
    for q in sorted(questions, key=lambda q: (q["asked"], q["id"])):
        known = [r for r in rows if r["resolved"] < q["asked"]]
        loss = {m: sum(brier(r["members"][m], r["outcome"]) for r in known) for m in members}
        best = min(loss.values())
        raw = {m: math.exp(-rate * (loss[m] - best)) for m in members}
        weights = {m: w / sum(raw.values()) for m, w in raw.items()}
        p = {m: forecasts[m][q["id"]] for m in members}
        rows.append({"id": q["id"], "asked": q["asked"], "resolved": q["resolved"], "outcome": q["outcome"],
                     "members": p, "weights": weights,
                     "equal": sum(p.values()) / len(p), "crowd": sum(weights[m] * p[m] for m in members)})
    return rows


def interval(pairs, groups, draws=2000, seed=0):
    """Mean difference in Brier score and its 95% interval, resampling whole forecast dates.

    pairs: (score a, score b) per question. Questions asked on one date share news, so they move together.
    """
    import random
    rng, by = random.Random(seed), {}
    for (a, b), g in zip(pairs, groups):
        by.setdefault(g, []).append(a - b)
    keys = list(by)
    means = []
    for _ in range(draws):
        pick = [x for k in rng.choices(keys, k=len(keys)) for x in by[k]]
        means.append(sum(pick) / len(pick))
    means.sort()
    every = [x for v in by.values() for x in v]
    return sum(every) / len(every), means[int(0.025 * draws)], means[int(0.975 * draws)]
