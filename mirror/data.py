"""Load question files and check that no row can leak its own future."""
import gzip
import json


def load(path):
    opener = gzip.open if str(path).endswith(".gz") else open
    with opener(path, "rt", encoding="utf-8") as f:
        text = f.read()
    rows = json.loads(text)["questions"] if text.lstrip().startswith("{\n") else [
        json.loads(line) for line in text.splitlines() if line.strip()]
    for q in rows:
        if q["resolved"] <= q["asked"]:
            raise ValueError(f"{q['id']}: must resolve after it is asked")
        if any(n["date"] >= q["asked"] for n in q.get("news", [])):
            raise ValueError(f"{q['id']}: news from the future")
    return rows


def kind(q):
    """Questions of one source can be of very different kinds: world records nearly always stand, vaccines nearly never arrive."""
    t = q["text"]
    if q["source"] == "wikipedia":
        return next((k for k in ("vaccine", "world record", "Elo rating", "ranking") if k in t), "wikipedia")
    if q["source"] == "acled":
        return "acled ten times" if "ten times" in t else "acled more"
    return q["source"]
