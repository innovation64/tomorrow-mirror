"""Write docs/data/ for the web demo from the recorded results.

    MIRROR_API=... python3 scripts/build_demo.py

The questions are the test market questions that have at least two related news items, those with the most news
first and further questions about the same news last. Results play no part in the choice or the order. Chinese text
is machine translated by the model behind MIRROR_API; zh_fixes.json holds corrections made by hand.
"""
import json
import os
import sys
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
from mirror.crowd import replay  # noqa: E402
from mirror.data import load  # noqa: E402
from mirror.roles import complete  # noqa: E402

NAMES = {  # rows of the results chart: name in summary.json -> label
    "always 50%": ("Always say 50%", "永远猜 50%", ""),
    "untuned base model": ("Qwen3.5-4B, untuned", "未训练的 Qwen3.5-4B", ""),
    "world model": ("World model", "世界模型", "ours"),
    "agents, equal weights": ("Role agents, averaged", "角色智能体平均", ""),
    "crowd": ("Whole crowd", "整个群体", "ours"),
    "market price": ("Market price", "市场价格", "market"),
}


def translate(texts):
    """Translate a list of strings, keeping its length and order."""
    schema = {"type": "object", "additionalProperties": False, "required": ["zh"], "properties": {"zh": {
        "type": "array", "items": {"type": "string"}, "minItems": len(texts), "maxItems": len(texts)}}}
    messages = [{"role": "system", "content":
                 "Translate every string in the JSON list into natural Simplified Chinese as used in mainland news. "
                 "Keep numbers, dates and the meaning exactly. Keep names with no common Chinese form in the "
                 'original. Reply with JSON only: {"zh": [...]}, one translation per string, in order.'},
                {"role": "user", "content": json.dumps(texts, ensure_ascii=False)}]
    for seed in range(3):
        try:
            zh = json.loads(complete(messages, schema, seed=seed, temperature=0.2, max_tokens=3500))["zh"]
            if len(zh) == len(texts) and all(zh):
                return zh
        except (ValueError, KeyError):
            pass
    if len(texts) == 1:
        raise SystemExit(f"could not translate: {texts[0]}")
    return [translate([t])[0] for t in texts]


def both(pairs):
    """Turn [(dict, key), ...] into {en, zh} fields in place."""
    pairs = [(d, k) for d, k in pairs if d[k]]
    for i in range(0, len(pairs), 6):
        part = pairs[i:i + 6]
        for (d, k), zh in zip(part, translate([d[k] for d, k in part])):
            d[k] = {"en": d[k], "zh": zh}


def arrange(cards):
    """Apply the corrections and put the cards in the order the page shows them."""
    with open(os.path.join(ROOT, "scripts/zh_fixes.json"), encoding="utf-8") as f:
        fixes = json.load(f)
    for c in cards:
        for field in [c["text"]] + [n["text"] for n in c["news"]]:
            field["zh"] = fixes.get(field["en"], field["zh"])
    seen, first, later = set(), [], []
    for c in sorted(cards, key=lambda c: (-len(c["news"]), c["asked"], c["id"])):
        news = {n["text"]["en"] for n in c["news"]}
        (later if news & seen else first).append(c)
        seen |= news
    return first + later


def main():
    market = [q for q in load(os.path.join(ROOT, "data/test.jsonl.gz")) if "market" in q]
    with open(os.path.join(ROOT, "results/world_seed0.json")) as f:
        world = json.load(f)
    with open(os.path.join(ROOT, "results/roles.jsonl")) as f:
        roles = {r["id"]: r["roles"] for r in map(json.loads, f)}
    names = list(next(iter(roles.values())))
    members = {"world model": world,
               **{n: {q["id"]: roles[q["id"]][n]["second"]["probability"] for q in market} for n in names}}
    crowd = {r["id"]: r["crowd"] for r in replay(market, members)}
    able = [q for q in market if len(q["news"]) >= 2]

    def card(q):
        said = {n: {"first": a["first"]["probability"], "second": a["second"]["probability"],
                    "summary": a["second"]["summary"], "chain": a["second"]["chain"]}
                for n, a in roles[q["id"]].items()}
        c = {k: q[k] for k in ("id", "asked", "resolved", "closes", "text", "criteria", "background", "url",
                               "source", "market", "outcome")}
        if c["criteria"]:
            c["background"] = ""  # the page shows the background only when there are no criteria
        c.update(news=[{k: n[k] for k in ("date", "text", "url")} for n in q["news"]],
                 world=round(world[q["id"]], 3), crowd=round(crowd[q["id"]], 3), roles=said)
        both([(c, "text"), (c, "criteria"), (c, "background")] + [(n, "text") for n in c["news"]]
             + [(s, "summary") for s in said.values()]
             + [(step, k) for s in said.values() for step in s["chain"] for k in ("because", "so")])
        return c

    with ThreadPoolExecutor(12) as pool:
        cards = arrange(list(pool.map(card, able)))
    with open(os.path.join(ROOT, "results/summary.json")) as f:
        s = json.load(f)
    n, table = s["questions"], s["market_questions"]
    note = {"en": f"Average Brier score on {n} market questions asked from {s['asked'][0]} to {s['asked'][1]}, "
                  f"after everything the model was trained on. Lower is better.",
            "zh": f"{n} 道市场题的平均 Brier 分数，提问时间 {s['asked'][0]} 至 {s['asked'][1]}，"
                  f"都晚于模型训练用到的事件。越低越好。"}
    rows = [{"name": {"en": en, "zh": zh}, "brier": table[k]["brier"], "kind": kind}
            for k, (en, zh, kind) in NAMES.items()]
    out = os.path.join(ROOT, "docs/data")
    os.makedirs(out, exist_ok=True)
    for name, value in (("questions", cards), ("results", {"note": note, "rows": rows})):
        with open(os.path.join(out, name + ".json"), "w") as f:
            json.dump(value, f, ensure_ascii=False)
    print(len(cards), "questions")


if __name__ == "__main__":
    main()
