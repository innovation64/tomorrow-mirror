"""Let the role agents discuss every market question in a file and record what they said.

    python3 scripts/run_roles.py data/test.jsonl.gz results/roles.jsonl
"""
import json
import os
import sys
from concurrent.futures import ThreadPoolExecutor, as_completed

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from mirror.data import load  # noqa: E402
from mirror.roles import discuss  # noqa: E402


def main(source, out, workers=20):
    done = set()
    if os.path.exists(out):
        with open(out) as f:
            done = {json.loads(line)["id"] for line in f}
    todo = [q for q in load(source) if "market" in q and q["id"] not in done]
    os.makedirs(os.path.dirname(out) or ".", exist_ok=True)
    with open(out, "a") as f, ThreadPoolExecutor(int(workers)) as pool:
        jobs = {pool.submit(discuss, q): q["id"] for q in todo}
        for i, job in enumerate(as_completed(jobs), 1):
            f.write(json.dumps({"id": jobs[job], "roles": job.result()}, ensure_ascii=False) + "\n")
            f.flush()
            if i % 50 == 0:
                print(f"{i}/{len(todo)}", flush=True)


if __name__ == "__main__":
    main(*sys.argv[1:])
