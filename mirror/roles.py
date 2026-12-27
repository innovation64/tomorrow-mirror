"""Role agents: a small group that reads the same news, argues for two rounds and shows its reasoning.

Works with any OpenAI-compatible endpoint (a local model server or a hosted API):

    export MIRROR_API=http://127.0.0.1:8000/v1  MIRROR_MODEL=Qwen/Qwen3.8-27B  MIRROR_KEY=...
"""
import datetime
import json
import os
import re
import urllib.request
from concurrent.futures import ThreadPoolExecutor

from .prompts import describe

ROLES = {
    "historian": "You reason from base rates. Ask how often events like this happened in comparable cases and "
                 "in the time available, and start from that number.",
    "insider": "You reason from the people involved. Work out who decides, what each of them wants, what they "
               "have already committed to, and what they can actually do before the deadline.",
    "newsreader": "You reason from the latest news. Weigh how direct, recent and reliable each item is, and say "
                  "so plainly when the news does not bear on the question.",
    "sceptic": "You look for how the obvious answer fails. Check the exact wording, the deadline and the rules "
               "for deciding the answer, and look for delays and technicalities.",
}

FORMAT = ('Reply with JSON only: {"chain": [{"because": "a fact or observation", "news": [1], '
          '"so": "what it makes more or less likely"}], "probability": 0.0, "summary": "one sentence"}. '
          "Use two to four steps in chain. In news, list the numbers of the news items the step rests on, or [] "
          "if it rests on background knowledge. probability is your chance, from 0.01 to 0.99, that the answer is Yes.")

STEP = {"type": "object", "additionalProperties": False, "required": ["because", "news", "so"], "properties": {
    "because": {"type": "string", "maxLength": 300},
    "news": {"type": "array", "items": {"type": "integer"}, "maxItems": 5},
    "so": {"type": "string", "maxLength": 300}}}
SCHEMA = {"type": "object", "additionalProperties": False, "required": ["chain", "probability", "summary"],
          "properties": {"chain": {"type": "array", "items": STEP, "minItems": 1, "maxItems": 4},
                         "probability": {"type": "number", "minimum": 0, "maximum": 1},
                         "summary": {"type": "string", "maxLength": 300}}}


def complete(messages, schema, seed=0, temperature=0.7, max_tokens=1200):
    """One chat call that returns text meant to match `schema`."""
    body = {"model": os.environ.get("MIRROR_MODEL", "Qwen/Qwen3.8-27B"), "messages": messages,
            "temperature": temperature, "max_tokens": max_tokens, "seed": seed,
            "chat_template_kwargs": {"enable_thinking": False},
            "response_format": {"type": "json_schema", "json_schema": {"name": "answer", "schema": schema}}}
    if os.environ.get("MIRROR_PLAIN"):  # for hosted APIs that reject the extra fields
        for key in ("chat_template_kwargs", "response_format", "seed"):
            body.pop(key)
    request = urllib.request.Request(
        os.environ.get("MIRROR_API", "http://127.0.0.1:8000/v1") + "/chat/completions", json.dumps(body).encode(),
        {"Content-Type": "application/json", "Authorization": "Bearer " + os.environ.get("MIRROR_KEY", "none")})
    with urllib.request.urlopen(request, timeout=300) as response:
        return json.load(response)["choices"][0]["message"]["content"]


def ask(messages, seed=0):
    return complete(messages, SCHEMA, seed)


def parse(text, items):
    """Read an answer. Citations of news that was never shown are dropped, not trusted."""
    found = re.search(r"\{.*\}", text, re.S)
    if not found:
        raise ValueError("no JSON in the answer")
    answer = json.loads(found.group())
    chain = [{"because": str(s["because"]), "so": str(s["so"]),
              "news": sorted({n for n in s.get("news", []) if isinstance(n, int) and 1 <= n <= items})}
             for s in answer["chain"]]
    return {"probability": min(0.99, max(0.01, float(answer["probability"]))),
            "summary": str(answer["summary"]), "chain": chain}


def answer(messages, items, tries=3):
    for seed in range(tries):
        try:
            return parse(ask(messages, seed), items)
        except (ValueError, KeyError, TypeError):
            continue
    return {"probability": 0.5, "summary": "no usable answer", "chain": [], "failed": True}


def days_left(question):
    """The time left, spelled out: small models often miscount the days between two dates."""
    if not question.get("closes"):
        return ""
    asked, closes = (datetime.date.fromisoformat(question[k]) for k in ("asked", "closes"))
    return f"\nTime left: {max(0, (closes - asked).days)} days, from {asked} to {closes}."


def discuss(question, roles=ROLES):
    """Two rounds. In the second, each role reads the others' first answers and may change its mind."""
    items = len(question.get("news", []))
    situation = describe(question) + days_left(question)

    def opening(role):
        return [{"role": "system", "content": f"You are the {role} in a forecasting group. {roles[role]} You know "
                                              f"nothing after the date you are given. {FORMAT}"},
                {"role": "user", "content": situation}]

    with ThreadPoolExecutor(len(roles)) as pool:
        first = dict(zip(roles, pool.map(lambda r: answer(opening(r), items), roles)))

        def revise(role):
            others = "\n".join(f"{name} ({a['probability']:.0%}): {a['summary']} " + " ".join(
                f"Because {s['because']}, {s['so']}." for s in a["chain"]) for name, a in first.items() if name != role)
            own = {k: first[role][k] for k in ("chain", "probability", "summary")}
            return answer(opening(role) + [
                {"role": "assistant", "content": json.dumps(own, ensure_ascii=False)},
                {"role": "user", "content": f"The others said:\n{others}\n\nChange your answer only where they give "
                                            f"you a reason you had missed. Reply in the same JSON format."}], items)

        second = dict(zip(roles, pool.map(revise, roles)))
    return {role: {"first": first[role], "second": second[role]} for role in roles}
