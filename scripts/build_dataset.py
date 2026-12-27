"""Build data/*.jsonl.gz from ForecastBench and dated Wikipedia news pages.

    git clone --depth 1 https://github.com/forecastingresearch/forecastbench-datasets fb
    python3 scripts/fetch_news.py fb news.json
    python3 scripts/build_dataset.py fb news.json

Every row holds only what was known on `asked`, plus the answer in `resolved` and `outcome`.
  train  resolved before CUT           (what the model may learn from)
  test   asked on or after CUT         (never used for training or tuning)
Questions asked before CUT and resolved after it are dropped, and so are market questions that had not
reached their closing date by the end of the split.
"""
import collections
import glob
import gzip
import hashlib
import json
import os
import random
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from mirror.news import parse_day  # noqa: E402
from mirror.search import Search  # noqa: E402

CUT = "2026-07-01"
END = "2026-12-20"  # close to the last update of the source data
MARKETS = {"manifold", "metaculus", "polymarket", "kalshi", "infer"}


def tidy(s, n):
    s = "" if s in (None, "N/A") else str(s)
    s = re.sub(r"\[([^\]]*)\]\(https?://[^)]*\)", r"\1", s)
    s = re.sub(r"https?://\S+", "", s)
    return re.sub(r"\s+", " ", s).strip()[:n]


def main(fb, news_file):
    pages = json.load(open(news_file))  # {freeze date: {day: {"revision": id, "text": wikitext}}}
    news = {f: [x for day in sorted(days, reverse=True) for x in parse_day(days[day]["text"], day) if day < f]
            for f, days in pages.items()}
    rng = random.Random(0)
    rows, seen = {"train": [], "test": []}, set()
    for path in sorted(glob.glob(f"{fb}/datasets/resolution_sets/*.json")):
        answers = json.load(open(path))
        due = answers["forecast_due_date"]
        qfile = f"{fb}/datasets/question_sets/{due}-llm.json"
        if not os.path.exists(qfile):
            continue
        questions = {(q["source"], q["id"]): q for q in json.load(open(qfile))["questions"]
                     if isinstance(q["id"], str)}
        by_question = collections.defaultdict(list)
        for r in answers["resolutions"]:
            if isinstance(r["id"], str) and r.get("resolved") and r["resolved_to"] in (0, 1) \
                    and (r["source"], r["id"]) in questions and r["resolution_date"] > due:
                by_question[r["source"], r["id"]].append(r)
        for key, found in sorted(by_question.items()):
            q, market = questions[key], key[0] in MARKETS
            asked = q["freeze_datetime"][:10]
            split = "test" if asked >= CUT else "train"
            if split == "train":
                found = [r for r in found if r["resolution_date"] < CUT]
            if not found:
                continue
            # A question that settles before its closing date has usually settled Yes ("X by March"). Keeping
            # those while the others are still open would select on the answer, so all must have closed.
            closes = tidy(q["market_info_close_datetime"], 10)
            if market and not "2000" < closes < (CUT if split == "train" else END):
                continue
            # Test markets: one row per real-world event. Otherwise one row per question and day, since two
            # forecast rounds can share a freeze date.
            once = key if market and split == "test" else (key, asked)
            if once in seen:
                continue
            seen.add(once)
            # Statistics questions repeat over many horizons: keep one, chosen at random.
            r = found[0] if market else rng.choice(sorted(found, key=lambda r: r["resolution_date"]))
            text = q["question"].replace("{forecast_due_date}", due).replace("{resolution_date}", r["resolution_date"])
            text = tidy(text.split("\n\n")[0] if not market else text, 400)
            short = key[1] if len(key[1]) <= 24 else key[1][:16] + hashlib.sha1(key[1].encode()).hexdigest()[:8]
            row = {"id": f"{key[0]}-{short}-{asked}", "source": key[0], "asked": asked, "text": text,
                   "background": tidy(q["background"], 700),
                   "criteria": tidy(q["market_info_resolution_criteria"], 500),
                   "closes": closes if market else r["resolution_date"],
                   "url": q["url"], "resolved": r["resolution_date"], "outcome": int(r["resolved_to"])}
            value = q["freeze_datetime_value"]
            if market:
                try:
                    row["market"] = float(value)
                except (TypeError, ValueError):
                    continue
            else:
                row["reference"] = tidy(f"{value} ({q['freeze_datetime_value_explanation']})", 400)
            row["news"] = []
            rows[split].append(row)
    search = Search()
    for asked in news:  # market questions only: a week of headlines says little about one weather station
        ask = [r for rs in rows.values() for r in rs if r["asked"] == asked and "market" in r]
        for r, found in zip(ask, search.relevant([r["text"] for r in ask], news[asked])):
            r["news"] = found
    os.makedirs("data", exist_ok=True)
    for split, rs in rows.items():
        rs.sort(key=lambda r: (r["asked"], r["id"]))
        with gzip.GzipFile(f"data/{split}.jsonl.gz", "wb", mtime=0) as f:
            f.write("".join(json.dumps(r, ensure_ascii=False) + "\n" for r in rs).encode())
        m = [r for r in rs if "market" in r]
        print(f"{split}: {len(rs)} rows, {len(m)} market ({sum(bool(r['news']) for r in m)} with news), "
              f"yes rate {sum(r['outcome'] for r in rs) / max(1, len(rs)):.3f}, "
              f"asked {rs[0]['asked']} to {rs[-1]['asked']}")


if __name__ == "__main__":
    main(*sys.argv[1:3])
