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
