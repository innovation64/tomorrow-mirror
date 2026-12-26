import json
import sys

from .agents import default_crowd
from .backtest import run, summary


def main():
    if len(sys.argv) != 2:
        sys.exit("usage: python3 -m mirror DATA.json")
    with open(sys.argv[1], encoding="utf-8") as f:
        data = json.load(f)
    if data.get("note"):
        print(data["note"], "\n")
    rows = run(data, default_crowd())
    for r in rows:
        print(f"{r['asked']}  {r['text']}")
        print(f"  crowd {r['crowd']:.0%}   actual {'yes' if r['outcome'] else 'no'}")
        for name, f in r["forecasts"].items():
            print(f"  - {name:9} {f.probability:.0%}  weight {r['weights'][name]:.2f}  {f.reason}")
    print("\nBrier score (lower is better)")
    for name, score in summary(rows).items():
        print(f"  {name:20} {score:.3f}")


if __name__ == "__main__":
    main()
