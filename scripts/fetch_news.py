"""Save Wikipedia's "Current events" pages as they stood on each forecast date.

    git clone --depth 1 https://github.com/forecastingresearch/forecastbench-datasets fb
    python3 scripts/fetch_news.py fb news.json

For every forecast date this keeps the seven days before it, each at the last revision saved before that
date, so later edits cannot leak in. It asks for one page at a time and can be stopped and restarted.
"""
import datetime
import glob
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from mirror.wiki import fetch  # noqa: E402


def freeze_dates(root):
    dates = set()
    for path in glob.glob(os.path.join(root, "datasets/question_sets/*-llm.json")):
        if os.path.exists(path.replace("question_sets", "resolution_sets").replace("-llm.json", "_resolution_set.json")):
            with open(path) as f:
                dates.add(json.load(f)["questions"][0]["freeze_datetime"][:10])
    return sorted(dates)


def main(root, out):
    saved = {}
    if os.path.exists(out):
        with open(out) as f:
            saved = json.load(f)
    for freeze in freeze_dates(root):
        days = saved.setdefault(freeze, {})
        for i in range(1, 8):
            day = datetime.date.fromisoformat(freeze) - datetime.timedelta(i)
            if day.isoformat() not in days:
                days[day.isoformat()] = fetch(freeze, day)
        with open(out, "w") as f:
            json.dump(saved, f)
        print(freeze, len(days), flush=True)


if __name__ == "__main__":
    main(*sys.argv[1:])
