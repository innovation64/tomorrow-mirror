"""Turn dated Wikipedia "Current events" pages into news items."""
import re


def clean(text):
    """Wikitext to plain text."""
    text = re.sub(r"<!--.*?-->|<ref.*?</ref>|<[^>]+>", "", text, flags=re.S)
    text = re.sub(r"\{\{[^{}]*?\|([^{}|]*)\|?[^{}|]*\}\}", r"\1", text)
    text = re.sub(r"\{\{[^{}]*\}\}", "", text)
    text = re.sub(r"\[\[(?:[^\]|]*\|)?([^\]]*)\]\]", r"\1", text)
    text = re.sub(r"\[https?://\S+\s*[^\]]*\]", "", text)
    text = re.sub(r"'{2,}", "", text)
    return re.sub(r"\s+", " ", text).strip(" *")


def parse_day(wikitext, day):
    """One item per leaf bullet. Parent bullets become its topic."""
    lines = [m.groups() for m in re.finditer(r"^(\*+)\s*(.+)$", wikitext or "", re.M)]
    items, parents = [], {}
    for i, (stars, raw) in enumerate(lines):
        depth = len(stars)
        parents = {d: t for d, t in parents.items() if d < depth}
        text = clean(raw)
        if i + 1 < len(lines) and len(lines[i + 1][0]) > depth:
            parents[depth] = text
            continue
        if len(text) < 25:
            continue
        url = re.search(r"\[(https?://\S+)", raw)
        items.append({"date": day, "topic": " / ".join(parents[d] for d in sorted(parents)),
                      "text": text[:400], "url": url.group(1) if url else ""})
    return items
