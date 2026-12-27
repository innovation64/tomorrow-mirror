"""What a forecaster is shown. The market price, the answer and its date are never included."""

SYSTEM = ("You forecast real events. You know only what is written here and what was known on the given date. "
          "Answer with one word, Yes or No.")


def describe(q, news=None):
    news = q.get("news", []) if news is None else news
    parts = [f"Today is {q['asked']}.", f"Question: {q['text']}"]
    if q.get("closes"):
        parts.append(f"Closes: {q['closes']}")
    if q.get("criteria"):
        parts.append(f"How it is decided: {q['criteria']}")
    if q.get("background"):
        parts.append(f"Background: {q['background']}")
    if q.get("reference"):
        parts.append(f"Latest value: {q['reference']}")
    if news:
        parts.append("Recent news:\n" + "\n".join(
            f"[{i}] {n['date']} {n['topic'] + ': ' if n.get('topic') else ''}{n['text']}"
            for i, n in enumerate(news, 1)))
    return "\n".join(parts)


def world_model_messages(q):
    return [{"role": "system", "content": SYSTEM},
            {"role": "user", "content": describe(q) + "\n\nWill the answer be Yes?"}]
