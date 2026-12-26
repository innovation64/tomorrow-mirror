"""Agents read the visible news and return a probability with a reason."""
from dataclasses import dataclass


@dataclass(frozen=True)
class Forecast:
    probability: float
    reason: str


@dataclass(frozen=True)
class KeywordAgent:
    """Placeholder agent. An LLM agent only needs the same name and forecast()."""
    name: str
    up: tuple = ()
    down: tuple = ()
    step: float = 0.15

    def forecast(self, question, news):
        p, seen = 0.5, []
        for item in news:
            text = item["text"].lower()
            for words, sign in ((self.up, 1), (self.down, -1)):
                for word in words:
                    if word in text:
                        p += sign * self.step
                        seen.append(f"{item['date']} '{word}'")
        return Forecast(min(0.95, max(0.05, p)), ", ".join(seen) or "no signal")


def default_crowd():
    return [
        KeywordAgent("optimist", up=("agree", "progress", "support")),
        KeywordAgent("sceptic", down=("delay", "dispute", "shortage")),
        KeywordAgent("balanced", up=("agree", "progress"), down=("delay", "dispute")),
    ]
