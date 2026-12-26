"""Replay questions in time order, score them, and calibrate agent weights."""
import math
from datetime import date


def brier(probability, outcome):
    return (probability - outcome) ** 2


def run(data, agents, rate=2.0):
    """Only news and resolved questions dated before a question are used for it."""
    for q in data["questions"]:
        if date.fromisoformat(q["resolved"]) <= date.fromisoformat(q["asked"]):
            raise ValueError(f"{q['id']}: must resolve after it is asked")
        if q["outcome"] not in (0, 1):
            raise ValueError(f"{q['id']}: outcome must be 0 or 1")

    rows = []
    for q in sorted(data["questions"], key=lambda q: date.fromisoformat(q["asked"])):
        asked = date.fromisoformat(q["asked"])
        news = [n for n in data["news"] if date.fromisoformat(n["date"]) < asked]
        # The agent never receives the outcome or the resolution date.
        visible = {k: q[k] for k in ("id", "text", "asked")}
        forecasts = {a.name: a.forecast(visible, news) for a in agents}

        known = [r for r in rows if date.fromisoformat(r["resolved"]) < asked]
        raw = {
            a.name: math.exp(-rate * sum(
                brier(r["forecasts"][a.name].probability, r["outcome"]) for r in known))
            for a in agents
        }
        total = sum(raw.values())
        weights = {name: w / total for name, w in raw.items()}
        rows.append({
            **q,
            "forecasts": forecasts,
            "weights": weights,
            "crowd": sum(weights[n] * f.probability for n, f in forecasts.items()),
            "equal": sum(f.probability for f in forecasts.values()) / len(forecasts),
        })
    return rows


def summary(rows):
    def mean(pick):
        return sum(brier(pick(r), r["outcome"]) for r in rows) / len(rows)

    scores = {
        "calibrated crowd": mean(lambda r: r["crowd"]),
        "equal-weight crowd": mean(lambda r: r["equal"]),
        "always 50%": mean(lambda r: 0.5),
    }
    for name in rows[0]["forecasts"]:
        scores[f"agent: {name}"] = mean(lambda r: r["forecasts"][name].probability)
    return scores
