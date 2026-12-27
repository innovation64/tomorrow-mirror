"""Command line.

    python3 -m mirror replay examples/toy.json
    python3 -m mirror ask "Will ... happen by 31 March 2027?" --closes 2027-03-31 [--agents]
"""
import argparse
import datetime
import json
import sys

from .agents import default_crowd
from .backtest import run, summary


def replay(path):
    with open(path, encoding="utf-8") as f:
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


def ask(a):
    question = {"asked": a.date, "text": a.question, "closes": a.closes, "criteria": a.criteria,
                "background": a.background, "news": []}
    if not a.no_news:
        from .search import Search
        from .wiki import week_before
        print("Reading the week's news ...", file=sys.stderr)
        question["news"] = Search().relevant([a.question], week_before(a.date))[0]
    for i, n in enumerate(question["news"], 1):
        print(f"[{i}] {n['date']}  {n['text']}")
    if not question["news"]:
        print("No related news from the past week.")
    answers = []
    if not a.agents_only:
        from .weights import adapter
        from .world import WorldModel
        p = WorldModel(adapter()).probabilities([question])[0]
        answers.append(p)
        print(f"\nworld model  {p:.0%}")
    if a.agents or a.agents_only:
        from .roles import discuss
        for role, said in discuss(question).items():
            first, second = said["first"], said["second"]
            if second.get("failed"):
                print(f"\n{role}  gave no usable answer")
                continue
            answers.append(second["probability"])
            print(f"\n{role}  {first['probability']:.0%} -> {second['probability']:.0%}  {second['summary']}")
            for step in second["chain"]:
                print(f"  - {step['because']} So: {step['so']} {''.join(f'[{n}]' for n in step['news'])}")
    if len(answers) > 1:
        print(f"\ncrowd (equal weights)  {sum(answers) / len(answers):.0%}")


def day(text):
    return datetime.date.fromisoformat(text).isoformat()


def main():
    argv = sys.argv[1:]
    if len(argv) == 1 and argv[0].endswith(".json"):  # the older form: python3 -m mirror DATA.json
        argv.insert(0, "replay")
    parser = argparse.ArgumentParser(prog="python3 -m mirror")
    commands = parser.add_subparsers(dest="command", required=True)
    c = commands.add_parser("replay", help="replay a file of past questions with the small rule-based crowd")
    c.add_argument("data")
    c = commands.add_parser("ask", help="forecast a new question")
    c.add_argument("question", help="a yes/no question, in English")
    c.add_argument("--closes", default="", type=day, help="last day the event can happen, YYYY-MM-DD")
    c.add_argument("--criteria", default="", help="how the answer is decided")
    c.add_argument("--background", default="")
    c.add_argument("--date", default=datetime.date.today().isoformat(), type=day, help="forecast as of this day (default today)")
    c.add_argument("--no-news", action="store_true")
    c.add_argument("--agents", action="store_true", help="also run the role agents (needs MIRROR_API)")
    c.add_argument("--agents-only", action="store_true", help="skip the world model; no GPU needed")
    a = parser.parse_args(argv)
    replay(a.data) if a.command == "replay" else ask(a)


if __name__ == "__main__":
    main()
