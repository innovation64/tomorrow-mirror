"""Grow a branching world for every demo question and write docs/data/worlds/.

    python3 scripts/build_worlds.py --url http://localhost:8000/v1 --model MODEL --stories stories.tsv

For each question a language model names three things that describe the situation on the day it was
asked, six things in it that can each be moved a little, and an old story with a similar shape. The
time up to the closing date is then played in three periods. In each period the model gives three ways
things could go, with a cause and a chance for each, and every one of them is continued on its own. A
request sees only what has happened so far on its path.
Each small change is then followed through the same world, fork by fork: does it reach this fork, by
what link, and how do the chances of the same three ways move? It can act only through what it has
already altered on that path, and where it does not reach, the chances stay exactly as they were.
The model never sees the result, the market price or any forecast.
Stories come from a tab-separated file with the columns id, tradition, title, source, pattern, facts.
"""
import argparse
import csv
import datetime
import json
import os
import random
import queue
import threading
import re
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STEPS = 3


def obj(**props):
    return {"type": "object", "additionalProperties": False, "required": list(props), "properties": props}


def several(n, items):
    return {"type": "array", "minItems": n, "maxItems": n, "items": items}


BOTH = obj(en={"type": "string"}, zh={"type": "string"})
TWICE = " Every text is given twice: en in plain English, zh in natural Simplified Chinese with the same meaning and no English words left in it. Write quotation marks in zh as 「」."
SETUP = """You set up a simulation of the real world for one question, standing on the day it was asked. Give:
- state: the three things whose condition matters most for how the question turns out. name: two to four words. now: its condition today in at most five words, from the news or well-known background.
- things: the six concrete things in this world that events act on: people in office, bodies, places, ships, goods, prices, weather, documents. Not abstractions such as trust. name: one to four words. now: what it is doing or its condition today in at most eight words, from the news or well-known background.
- actions: six small changes for a butterfly effect, one for each of the six things in the same order: the thing it starts from is that one. Each is an everyday turn of chance on that day or in the next few days that could easily have gone the other way, such as a delay, a missed call, bad weather, a leaked note, one ship turning back or one extra meeting. Each is small in itself, is not a decision by a head of state, and does not touch the question directly, yet for each you can see a chain of causes that could lead from it to the outcome. Some could nudge things towards Yes, others towards No, and no two work by the same chain. Nobody falls ill, is hurt or dies in it. Name the kind of person or body involved, never an invented name. label: at most eight words. text: one sentence that says only what happens, not what follows from it. chain: the three links from it to the outcome, each saying in at most twenty words who does what differently because of the link before. Prefer changes whose first link is something a person who matters here would really do; leave out those that a routine would swallow.
- story: the id of the old story whose pattern of events is most like this question. In echo, say in one sentence what is alike and in one sentence where the likeness ends. The story says nothing about how likely anything is; do not suggest that it does. Do not mock or glorify suffering.""" + TWICE
PLAN = """You set up a simulation for one person who has a plan with a date and wants it to work. Stand on today. Give:
- state: the three things whose condition decides whether the plan works. name: two to four words. now: its condition today in at most five words, from what the person said or what is usual.
- things: six concrete things or people the plan hangs on, such as a supplier, a permit, the weather, a booking, a tool, a helper. name: one to four words. now: its condition today in at most eight words.
- actions: six things this person could do about it in the next few days, one for each of the six things in the same order. Each is one definite step that an ordinary person can take, with who to ask or what to book, change, check or give up. Be honest: include one that most people would do first although it helps little, and at least one that costs money or means giving something up. None simply assumes success, and no two work by the same chain. None makes the goal itself smaller or later: the amount and the day the person named stay as they are, in otherwise too. Every step is lawful and safe for this person as they are today: whoever is still waiting for a licence, permit or approval does nothing that needs it, such as driving alone before the driving test or trading before the licence. label: at most eight words, starting with a verb. text: one sentence that says only what the person does. cost: what it takes in at most eight words, such as "two phone calls" or "a second deposit"; no exact sums unless given. send: the message the person can send or say right away to start it, two to four sentences in the first person, polite and concrete, ending with a clear question or request; put details that are not known in square brackets, such as [name] or [date]. If the step needs nobody else, a note to oneself with the first thing to do. chain: the three links from it to the plan working, each saying in at most twenty words who does what differently because of the link before.
- watch: what to look at on the two check dates that are given. sign: in at most fifteen words, something the person can see, count or ask on that day which shows whether the plan is on course. otherwise: in at most twenty words, what to do on that same day if it is not.
- story: the id of the old story whose pattern of events is most like this plan. In echo, say in one sentence what is alike and in one sentence where the likeness ends. The story says nothing about how likely anything is. Do not mock or glorify suffering.
If causes behind the plan are listed, build on them: at least two of the three items of state and three of the six things come from those causes and from what the person answered, named as exactly as they are there. Never use a name that would fit any plan, such as budget, time, preparation, team or weather, unless this very plan hangs on it.
Call the person "you", never "the owner" or "the couple". Do not invent facts about the person. Nobody falls ill, is hurt or dies.""" + TWICE
STEP = """You simulate the real world one period at a time. You are given a question, what was known on the day it was asked, and what has happened since on this path. Give three different ways the next period could go. They must exclude each other and differ in what they mean for the question.
- label: the development in at most eight words, as a plain statement of what happens.
- event: the same in one or two sentences with its cause. It must follow from the state and from what has already happened, and must never contradict it. Things usually move slowly and official steps take their usual time, so one of the three is normally that little changes. Do not invent names of people or exact figures.
- because: one sentence of at most 25 words that names the cause, taken from the state, the news or what has already happened, and the mechanism by which it leads to this development.
- chance: how likely this development is, in percent, given this path. The three add up to 100. Judge soberly: dramatic turns within a few weeks are rare, and what is already under way usually continues.
- news: the numbers of the given news items this grows out of, or an empty list.
- state: the condition of each of the three things at the end of the period, in the given order, at most five words each. Keep the wording when nothing has changed.""" + TWICE
LAST = """
- resolves: this is the last period. Say for each development whether the question then resolves Yes or No under its rules, given everything on this path. The event must make this clear. The chances of the Yes and No developments must add up to how likely each answer is."""

FIGURES = "Do not invent names of people or exact figures."
OWN = "Do not invent names of people. Figures are wanted here: where the person named an amount, say in the event how much of it is done by the end of the period, in the person's own unit. It never falls back from one period to the next. The amount aimed at stays the one the person named, whatever happens on the way."
OWN_LAST = """
- outcome: this is the last period. What stands at the end of it, in at most ten words, in zh at most eighteen characters. An amount if the person named one: how many out of how many, in the person's own unit. Otherwise the date on which it was done, or what exactly was still missing on the day. The event says the same. The three outcomes differ from each other.
- resolves: Yes or No, read off the outcome alone. Everything sold, or done on or before the day, is Yes even if it was close; anything short of the full amount the person named is No, also when less was made or brought and all of that is gone. The chances of the Yes and No developments must add up to how likely each answer is."""
OWN_CHANGE = """
- outcome: this is the last period. For each of the three, what stands at the end in the changed world, in at most ten words, in zh at most eighteen characters, in the same form and unit as the outcome given for it. The amount or date may move with the effect, but it stays on the same side: what was reached is still reached, what fell short still falls short. The amount aimed at is the same in both worlds. The event says the same."""

CHANGE = """You trace one small change through a simulated world, the way a historian weighs a counterfactual. You are given a question, what was known on the day it was asked, the small change, what has happened since on this path and what the change has done so far. Then come the three ways the next period could go in the world without the change, with their chances. Everything else is the same in both worlds.
- reach: does the effect of the change arrive in this period? none, faint, clear or strong. It can act only through something it has already altered: the change itself in the first period, later the effects listed so far. It never jumps to the outcome. In the first period the change has just happened, so it usually alters something that somebody does. After that it differs from path to path: where large forces, fixed procedures or other people's plans absorb it, it fades to none; where the situation on this path hangs on the very thing it altered, it is passed on or grows. A possible chain is given as one idea of how it might travel. It may be wrong or break off, and on this path it may travel another way. If it was none before, it can only come back through a named effect that was left waiting.
- link: one sentence of at most 35 words. If it arrives: what was altered, who therefore acts differently and how, and which way that tips things. If not: what absorbed it. Use concrete actors and mechanisms, not words like tension or momentum.
- ways: for each of the three, in the given order, chance: its chance in percent in the changed world. The three add up to 100. Judge every way against the goal as it was first set. If the change leaves less to reach it with, such as fewer goods made, reaching it becomes less likely, never more. faint moves a chance by about 1 to 3 points, clear by about 4 to 10, strong by more. event: what happens in one or two sentences in the changed world. The development stays the same; the way it comes about shows the effect if there is one. state: the condition of each of the three things at the end of the period, at most five words each.""" + TWICE


HEADERS = {"Content-Type": "application/json", "Authorization": "Bearer " + os.environ.get("MIRROR_KEY", "none")}  # a key only for hosted servers


def ask(a, *rest):
    """One reply that fits the schema. With a.patience set, a second try starts beside a slow one and the first to finish counts."""
    if not getattr(a, "patience", None):
        return ask_once(a, *rest)
    done = queue.Queue()

    def go(seed):
        try:
            done.put(ask_once(a, *rest[:3], seed, *rest[4:]))
        except BaseException as e:  # ask_once gives up with SystemExit
            done.put(e)

    threading.Thread(target=go, args=(rest[3],), daemon=True).start()
    try:
        r = done.get(timeout=a.patience)
    except queue.Empty:
        threading.Thread(target=go, args=(rest[3] + 77,), daemon=True).start()
        r = done.get()
        if isinstance(r, BaseException):
            r = done.get()
    if isinstance(r, BaseException):
        raise SystemExit(str(r))
    return r


def ask_once(a, system, user, schema, seed, heat, wrong=None):
    """wrong(reply) names what contradicts the plan, or nothing. After four tries the last reply is returned as it is."""
    body = {"model": a.model, "temperature": heat, "top_p": 0.95, "max_tokens": 8000, "seed": seed,
            "chat_template_kwargs": {"enable_thinking": False},
            "response_format": {"type": "json_schema", "json_schema": {"name": "reply", "schema": schema}},
            "stop": ["\t\t\t"],  # now and then the model gets lost in blanks between two fields
            "messages": [{"role": "system", "content": system + "\nReply with compact JSON on one line."}, {"role": "user", "content": user}]}
    req = urllib.request.Request(a.url.rstrip("/") + "/chat/completions", json.dumps(body).encode(),
                                 HEADERS)
    for go in range(4):
        body["seed"] = seed + 1000 * go
        req.data = json.dumps(body).encode()
        try:
            with urllib.request.urlopen(req, timeout=240) as r:
                reply = json.loads(json.load(r)["choices"][0]["message"]["content"])
            if translated(reply) or mend(a, reply, seed):
                why = wrong(reply) if wrong else None
                if not why or go == 3:
                    return reply
                body["messages"][1]["content"] = f"{user}\nAn earlier try was wrong: {why} Do not repeat that."
                continue
            why = "a text is not translated: " + json.dumps(reply, ensure_ascii=False)
        except urllib.error.HTTPError as e:
            raise SystemExit(f"the server refused the request: {e.read().decode()[:400]}")
        except (ValueError, KeyError, TimeoutError) as e:
            why = repr(e)
        except OSError as e:  # the connection broke
            why = repr(e)
            time.sleep(20 * (go + 1))
    raise SystemExit("no usable reply for: " + user[:200] + "\n" + why)


def mend(a, x, seed):
    """Write again only the zh texts that failed the check; False if one still fails."""
    if isinstance(x, list):
        return all([mend(a, y, seed) for y in x])
    if not isinstance(x, dict) or translated(x):
        return True
    if not (isinstance(x.get("zh"), str) and isinstance(x.get("en"), str)):
        return all([mend(a, y, seed) for y in x.values()])
    if re.search("[\u4e00-\u9fff]", x["en"]):
        return False
    body = {"model": a.model, "temperature": 0.3, "max_tokens": 600, "chat_template_kwargs": {"enable_thinking": False},
            "messages": [{"role": "user", "content": "Translate into plain, natural Simplified Chinese. Leave no English word in it. "
                                                     "Answer with the translation only.\n\n" + x["en"]}]}
    for go in range(4):
        body["seed"] = seed + go
        req = urllib.request.Request(a.url.rstrip("/") + "/chat/completions", json.dumps(body).encode(), HEADERS)
        with urllib.request.urlopen(req, timeout=120) as r:
            new = {**x, "zh": json.load(r)["choices"][0]["message"]["content"].strip()}
        if translated(new):
            x.update(new)
            return True
    if translated(new, strict=False):  # a name that has no Chinese form
        x.update(new)
        return True
    return False


def translated(x, strict=True):
    """Is every zh text really Chinese and complete, and every en text free of it? Unless strict, single foreign words may stay."""
    if isinstance(x, list):
        return all(translated(y, strict) for y in x)
    if not isinstance(x, dict):
        return True
    if isinstance(x.get("zh"), str) and isinstance(x.get("en"), str):
        han = sum("\u4e00" <= c <= "\u9fff" for c in x["zh"])
        cut = len(x["en"]) > 60 and len(x["zh"]) * 8 < len(x["en"])
        return han > 0 and not re.search("[\u4e00-\u9fff]", x["en"]) and not cut and not (strict and re.search(r"(?<![A-Za-z])([a-z]{4,}|Yes|No|Name|name|Date|date)(?![A-Za-z])", x["zh"])) and han * 2 > len(re.sub(r"\b[A-Z]+\b|[^A-Za-z]", "", re.sub(r"([A-Za-z]+)", r" \1 ", x["zh"])))
    return all(translated(y, strict) for y in x.values())


DIGITS = {c: i for i, c in enumerate("零一二三四五六七八九")} | {"两": 2}
COUNT = r"(?<![几数\d一二两三四五六七八九十百千])(\d[\d,]*(?:\.\d+)?|[一二两三四五六七八九十百千]+)"


def number(x):
    """12, 1,200 and 二十五 as numbers."""
    if x[0].isdigit():
        return float(x.replace(",", ""))
    total = last = 0
    for c in x:
        if c in "十百千":
            total, last = total + (last or 1) * {"十": 10, "百": 100, "千": 1000}[c], 0
        else:
            last = DIGITS[c]
    return total + last


def goal(q):
    """The one amount a plan is about, as (60, "盒"), or None if it names none or several."""
    if "ask" not in q:
        return None
    found = [(least, number(n), unit) for least, n, unit in re.findall(r"(至少|达到|不少于)?\s*(?<![\d第分])" + COUNT + r"\s*([万千]?[\u4e00-\u9fff])", re.sub(r"\d{4}-\d\d?-\d\d?", "", q["text"]["zh"]))
             if unit not in "年月日号天点时分秒周岁届楼万" and (n[0].isdigit() or number(n) >= 10)]
    found = {x[1:] for x in found if x[0]} or {x[1:] for x in found}  # "300 tickets, at least 240 sold" is about the 240
    return found.pop() if len(found) == 1 else None


def fixed(q):
    """The goal, said once more so that nothing on the way can move it."""
    g = goal(q)
    return ["The goal is fixed as the question puts it" + (f": {g[0]:g} {g[1]}, no fewer." if g else ".")
            + " It is never made smaller, later or easier, and the answer is judged against it alone. Doing less and finishing that is not reaching it."]


def slip(q, reply, passed, sides=None):
    """Name what in a reply contradicts the goal or the calendar, or return None. sides says which ways reach the goal."""
    if "ask" not in q:
        return None
    g = goal(q)
    for i, w in enumerate(reply["ways"]):
        texts = [w[k]["zh"] for k in ("label", "because", "event", "outcome") if k in w] + ([reply["link"]["zh"]] if "link" in reply else [])
        for t in texts:
            for x in re.findall(COUNT + r"天(?:已经?)?过去|(?:过去了?|过了)" + COUNT + "天", t):
                if number(x[0] or x[1]) > passed:
                    return f"it speaks of more days gone by than the {passed} there are from today to the end of this period."
            if g:
                of = "|" + COUNT + r"\s*" + g[1] + "[中里]" if "outcome" in w and t == w["outcome"]["zh"] else ""  # "35 of 40"
                unit = COUNT + r"\s*多?" + g[1]
                for x in re.finditer(rf"(?:减(?!少约?\d)|缩|改|(?:只|仅|最终|决定|改)[^，。；、]{{0,3}}(?:做|烤|备|带(?!来)|定|产(?!出)|印))[^，。；、]{{0,8}}?{unit}|(?<!一)(?:共|总量|总共|目标)[为是]?{unit}(?!售|卖|已){of}", t):
                    clause = re.split("[，。；、]", t[:x.start()])[-1] + x[0]
                    if re.search("剩|缺|差", clause):  # what is still missing may shrink
                        continue
                    if number(next(n for n in x.groups() if n)) < g[0]:
                        return f"it makes the amount aimed at smaller than {g[0]:g} {g[1]} (「{x[0]}」). The goal stays {g[0]:g}, and nothing less is made or brought on purpose."
        if g and "outcome" in w:
            t, yes = w["outcome"]["zh"], sides[i] if sides else w["resolves"] == "Yes"
            named = [number(n) for n in re.findall(COUNT + r"\s*多?" + g[1], t)]
            left = re.search("剩|未|没|差|缺|仅|只", t)
            if yes and any(n < g[0] for n in named):
                return f"an outcome counts as reached with less than {g[0]:g} {g[1]}: {w['outcome']['en']}."
            if not yes and named and min(named) >= g[0] and not left:
                return f"an outcome counts as fallen short although it says the full amount: {w['outcome']['en']}."
    return None


def between(days, step):
    """How long after today the period after `step` begins and ends."""
    return [(datetime.date.fromisoformat(d) - datetime.date.fromisoformat(days[0])).days for d in days[step:step + 2]]


def known(q):
    if "ask" in q:  # somebody's own plan
        return "\n".join([f"Today is {q['asked']}. The day that counts is {q['closes']}.", f"Question: {q['text']['en']}",
                          f"Yes means: {q['yes']['en']}. No means: {q['no']['en']}.", f"What the person said: {q['background']['en']}", *fixed(q), "In every text call the person \"you\", in zh 你, never \"the person\" or 此人.", *q.get("calendar", []),
                          *([f"In the person's own words: {json.dumps(q['said'], ensure_ascii=False)}. Keep every number with the unit written there; in zh copy the unit word itself, never a different one."] if q.get("said") else []), *behind(q),
                          *([listed(q["news"], "Looked up for this plan. Facts about how such things usually go count for more than a good feeling, but a fact from another place or year only shows what is usual there:")]
                            if q["news"] else ["There is no news to go by. Use what is usual for the place and the season."])])
    rules = q["criteria"] or q["background"] or q["text"]
    return "\n".join([f"Asked on {q['asked']}. The question closes on {q['closes']}.", f"Question: {q['text']['en']}",
                      f"Rules: {rules['en']}", listed(q["news"], "Known on the day it was asked, from the news and from what was looked up:" if any("quote" in x for x in q["news"])
                                                      else "News known on the day it was asked:")])


PULL = {"helps": " This helps: it makes Yes likelier than usual.", "hurts": " This hurts: it makes Yes less likely than usual.", "neither": ""}


def behind(q):
    """What may lie behind a plan, and what the person answered when asked about it."""
    if not q.get("behind"):
        return []
    out = ["What may lie behind it. These are guesses, not facts; what the person answered is a fact and counts for more:"]
    for r in q["behind"]:
        said = r["answers"][r["said"]] if r.get("said") is not None else None
        out.append(f"- {r['really']['en']} Asked \"{r['ask']['en']}\", " + (f"the person answered \"{said['label']['en']}\": {said['means']}{PULL[said['pull']]}" if said else "the person has not answered."))
    if any(r.get("said") is not None for r in q["behind"]):
        out.append("These answers are the best that is known about this very case. Start from how often such a matter works out for people in general, then move the chance of Yes clearly up for every answer that helps and clearly down for every one that hurts, already in the first period, and keep to it in every later one.")
    return out


def listed(news, title):
    return "\n".join([title] + [f"[{i}] {x['date'] or 'no date'} {x['text']['en']}" + (f" ({x['title']})" if "quote" in x else "") for i, x in enumerate(news, 1)])


def informed(q, looked):
    """The question with the facts that were looked up for it behind its news, under one numbering."""
    return {**q, "news": q["news"] + looked["facts"]} if looked else q


def grow(a, q, state, told, days, step, seed):
    """Return the three ways the period after `step` could go, each with its own continuation."""
    n, last = len(q["news"]) or 1, step == STEPS - 1
    shape = dict(label=BOTH, because=BOTH, event=BOTH, chance={"type": "integer", "minimum": 1, "maximum": 98},
                 news={"type": "array", "maxItems": n, "items": {"type": "integer", "minimum": 1, "maximum": n}},
                 state=several(len(state), BOTH))
    plan, rule = "ask" in q, STEP + (LAST if last else "")
    if last:
        shape["resolves"] = {"type": "string", "enum": ["Yes", "No"]}
    if plan:
        rule = STEP.replace(FIGURES, OWN) + (OWN_LAST if last else "")
    if plan and last:  # what comes of it is settled before how likely it is
        shape = {k: shape.get(k, BOTH) for k in ("label", "because", "event", "outcome", "resolves", "chance", "news", "state")}
    gone, passed = between(days, step)
    r = ask(a, rule, "\n".join(told + [f"Write the period from {days[step]} to {days[step + 1]}." + (f" It begins {gone} and ends {passed} days after today; no more time than that has gone by." if plan else "")]),
            obj(ways=several(3, obj(**shape))), seed, 0.7, lambda x: slip(q, x, passed))
    total = sum(w["chance"] for w in r["ways"])
    out = []
    for i, w in enumerate(r["ways"]):
        node = {"label": w["label"], "because": w["because"], "event": w["event"], "p": round(w["chance"] / total, 4), "news": sorted(set(w["news"])) if q["news"] else [], "state": w["state"]}
        if last:
            node["yes"] = w["resolves"] == "Yes"
            if plan:
                node["outcome"] = w["outcome"]
        else:
            node["next"] = (told + [f"{days[step]} to {days[step + 1]}: {w['event']['en']} State now: "
                                    + "; ".join(f"{s['name']['en']}: {v['en']}" for s, v in zip(state, w["state"]))], 3 * seed + i + 1)
        out.append(node)
    return out


MOST = {"none": 0, "faint": 0.03, "clear": 0.1, "strong": 1}  # how far a chance can move, as CHANGE says


def retrace(a, q, state, told, days, step, seed, ways):
    """Follow the change through one fork. Return its link and the same three ways in the changed world."""
    ends = "outcome" in ways[0]
    check = lambda x: slip(q, x, between(days, step)[1], [w.get("yes") for w in ways])
    each = obj(chance={"type": "integer", "minimum": 0, "maximum": 99}, event=BOTH, **({"outcome": BOTH} if ends else {}), state=several(len(state), BOTH))
    ending = lambda w: " Outcome: " + w["outcome"]["en"] + (" (reached)." if w["yes"] else " (fell short).") if ends else ""
    r = ask(a, CHANGE + (OWN_CHANGE if ends else ""), "\n".join(told + [f"The period from {days[step]} to {days[step + 1]} in the world without the change" + (f" (it ends {between(days, step)[1]} days after today):" if "ask" in q else ":")]
                                 + [f"{i}. {w['label']['en']}. {w['event']['en']}{ending(w)} Chance {round(100 * w['p'])}%. State at the end: "
                                    + "; ".join(v["en"] for v in w["state"]) for i, w in enumerate(ways, 1)]),
            obj(reach={"type": "string", "enum": ["none", "faint", "clear", "strong"]}, link=BOTH, ways=several(3, each)), seed, 0.5, check)
    if check(r):  # still wrong after every try: no effect is better than a false one
        print("dropped:", check(r), flush=True)
        r = {**r, "reach": "none", "link": {"en": "What the change does here could not be worked out, so nothing is counted for it.", "zh": "这一步在这里的影响没能算清，所以不计入。"}}
    total = sum(x["chance"] for x in r["ways"])
    none, out = r["reach"] == "none" or not total, []
    new = [w["p"] if none else x["chance"] / total for w, x in zip(ways, r["ways"])]
    far = max(abs(n - w["p"]) for n, w in zip(new, ways))
    part = min(1, MOST[r["reach"]] / far) if far else 1  # a faint effect moves the chances faintly, whatever was written
    for i, (w, x) in enumerate(zip(ways, r["ways"])):
        node = {**w, "p": round(w["p"] + part * (new[i] - w["p"]), 4)}
        if not none:
            node.update({k: x[k] for k in ("event", "state", "outcome") if k in x})
        if "next" in w:
            node["next"] = (told + [f"{days[step]} to {days[step + 1]}: {node['event']['en']} State now: "
                                    + "; ".join(f"{s['name']['en']}: {v['en']}" for s, v in zip(state, node["state"])),
                                    f"What the change did in this period ({r['reach']}): {r['link']['en']}"], 3 * seed + i + 1, w["next"])
        out.append(node)
    return {"reach": r["reach"], "link": r["link"]}, out


def order(trees):
    """Put the ways of every fork in the same order in all worlds, from No to Yes in the unchanged one."""
    first = [chance(w["next"]) if "next" in w else w["yes"] for w in trees[0]]
    rank = sorted(range(3), key=lambda i: first[i])
    for t in trees:
        t[:] = [t[i] for i in rank]
    if "next" in trees[0][0]:
        for i in range(3):
            order([t[i]["next"] for t in trees])


def chance(ways):
    return sum(w["p"] * (chance(w["next"]) if "next" in w else w["yes"]) for w in ways)


def setup(a, q, stories):
    """Return what the world of a question or a plan is made of."""
    plan = "ask" in q
    offer = random.Random(q["id"]).sample(sorted(stories), 16)
    act = dict(label=BOTH, text=BOTH, chain=several(3, BOTH), **({"cost": BOTH, "send": BOTH} if plan else {}))
    first, end = (datetime.date.fromisoformat(q[k]) for k in ("asked", "closes"))
    days = [str(first + (end - first) * i // STEPS) for i in range(STEPS + 1)]
    more = {"watch": several(2, obj(sign=BOTH, otherwise=BOTH))} if plan else {}
    r = ask(a, PLAN if plan else SETUP, known(q) + (f"\nCheck dates: {days[1]} and {days[2]}." if plan else "") + "\nOld stories:\n" + "\n".join(
        f"{i}: {stories[i]['title']} ({stories[i]['pattern']}) {stories[i]['facts']}" for i in offer),
        obj(state=several(3, obj(name=BOTH, now=BOTH)), things=several(6, obj(name=BOTH, now=BOTH)), actions=several(6, obj(**act)),
            story={"type": "string", "enum": offer}, echo=BOTH, **more), 0, 0.7)
    s = stories[r["story"]]
    told = ask(a, "Translate the Chinese texts into plain English. Use the usual English names of people and books.",
               json.dumps({k: s[k] for k in ("title", "source", "facts")}, ensure_ascii=False),
               obj(**{k: {"type": "string"} for k in ("title", "source", "facts")}), 0, 0.1)
    r["story"] = {k: {"en": told[k], "zh": s[k]} for k in told}
    r["days"] = days
    r["model"] = a.model
    return r


def start(q, w):
    return [known(q), f"State on {w['days'][0]}: " + "; ".join(f"{s['name']['en']}: {s['now']['en']}" for s in w["state"])]


def begin(q, w, x):
    """The first request for a change or, in a plan, for something the person does."""
    return start(q, w) + [f"The small change, just after {w['days'][0]}: {x['text']['en']} A possible chain: " + " Then: ".join(c["en"] for c in x["chain"])]


def load():
    """The questions of the past, then the plans, numbered as on the page."""
    data = os.path.join(ROOT, "docs/data")
    out = []
    for name in ("questions.json", "plans.json"):
        with open(os.path.join(data, name), encoding="utf-8") as f:
            out += json.load(f)
    return out


def build(a, pool, questions, stories, tell=lambda step: None):
    """Return the finished world of every question or plan. tell hears when a stage is over."""
    worlds, open_ends = list(pool.map(lambda q: setup(a, q, stories), questions)), []
    tell(1)
    for q, w in zip(questions, worlds):
        told = start(q, w)
        w["root"] = {"next": (told, 0)}
        open_ends.append((q, w, w["root"]))
    for step in range(STEPS):
        grown = pool.map(lambda x: grow(a, x[0], x[1]["state"], x[2]["next"][0], x[1]["days"], step, x[2]["next"][1]), open_ends)
        for (_, _, node), ways in zip(open_ends, grown):
            node["next"] = ways
        open_ends = [(q, w, way) for q, w, node in open_ends for way in node["next"] if "next" in way]
    tell(2)
    open_ends = []
    for q, w in zip(questions, worlds):
        w["changed"] = [{"next": (begin(q, w, x), 0, w["root"]["next"])} for x in w["actions"]]
        open_ends += [(q, w, root) for root in w["changed"]]
    for step in range(STEPS):
        grown = pool.map(lambda x: retrace(a, x[0], x[1]["state"], x[2]["next"][0], x[1]["days"], step, *x[2]["next"][1:]), open_ends)
        for (_, _, node), (effect, ways) in zip(open_ends, grown):
            node["next"], node["effect"] = ways, effect  # the effect belongs to the fork that follows this node
        open_ends = [(q, w, way) for q, w, node in open_ends for way in node["next"] if "next" in way]
    for w in worlds:
        w["effects"] = [None] + [root["effect"] for root in w["changed"]]
        w["trees"] = [w.pop("root")["next"]] + [root["next"] for root in w.pop("changed")]
        order(w["trees"])
    return worlds


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--url", required=True)
    p.add_argument("--model", required=True)
    p.add_argument("--stories", required=True)
    p.add_argument("--workers", type=int, default=96)
    p.add_argument("--search", action="store_true", help="let the model look things up first, see scripts/lookup.py")
    p.add_argument("--only", type=int, nargs="*", help="numbers of the questions to do")
    a = p.parse_args()
    with urllib.request.urlopen(urllib.request.Request(a.url.rstrip("/") + "/models", headers=HEADERS), timeout=20) as r:  # some servers answer to any name
        served = [m["id"] for m in json.load(r)["data"]]
    if a.model not in served:
        raise SystemExit(f"{a.model} is not served there, only {served}")
    data = os.path.join(ROOT, "docs/data")
    out = os.path.join(data, "worlds")
    os.makedirs(out, exist_ok=True)
    questions = list(enumerate(load()))
    if a.only is not None:
        questions = [questions[i] for i in a.only]
    with open(a.stories, encoding="utf-8") as f:
        stories = {r["id"]: r for r in csv.DictReader(f, delimiter="\t")}

    looked = [None] * len(questions)
    if a.search:
        from lookup import engine, lookup
        find = engine()
        with ThreadPoolExecutor(8) as pool:
            looked = [{"facts": facts, **record} for facts, record in pool.map(lambda x: lookup(a, x[1], find), questions)]
    with ThreadPoolExecutor(a.workers) as pool:
        worlds = build(a, pool, [informed(q, x) for (_, q), x in zip(questions, looked)], stories)
    for (i, q), w, x in zip(questions, worlds, looked):
        if x:
            w["looked"] = x
        with open(os.path.join(out, f"{i}.json"), "w", encoding="utf-8") as f:
            json.dump(w, f, ensure_ascii=False, separators=(",", ":"))
        print(i, [round(chance(t), 2) for t in w["trees"]], q["text"]["en"][:60], flush=True)


if __name__ == "__main__":
    main()
