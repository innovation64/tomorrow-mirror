import unittest

from mirror.agents import Forecast
from mirror.backtest import run, summary


class Fixed:
    def __init__(self, name, p):
        self.name, self.p, self.calls = name, p, []

    def forecast(self, question, news):
        self.calls.append((question, news))
        return Forecast(self.p, "fixed")


def q(id, asked, resolved, outcome=1):
    return dict(id=id, text=id, asked=asked, resolved=resolved, outcome=outcome)


class BacktestTest(unittest.TestCase):
    def test_agents_cannot_see_the_future(self):
        a = Fixed("a", 0.5)
        news = [dict(date=d, text=d) for d in ("2030-01-01", "2030-01-02", "2030-01-03")]
        run({"news": news, "questions": [q("x", "2030-01-02", "2030-01-05")]}, [a])
        question, seen = a.calls[0]
        self.assertEqual([n["date"] for n in seen], ["2030-01-01"])
        self.assertNotIn("outcome", question)
        self.assertNotIn("resolved", question)

    def test_only_resolved_questions_change_weights(self):
        rows = run({"news": [], "questions": [
            q("one", "2030-01-01", "2030-01-10"),
            q("two", "2030-01-05", "2030-01-20"),
            q("three", "2030-01-15", "2030-01-30"),
        ]}, [Fixed("good", 0.9), Fixed("bad", 0.1)])
        self.assertAlmostEqual(rows[1]["weights"]["good"], 0.5)
        self.assertGreater(rows[2]["weights"]["good"], 0.5)

    def test_coin_flip_baseline(self):
        rows = run({"news": [], "questions": [q("x", "2030-01-01", "2030-01-02")]}, [Fixed("a", 1.0)])
        self.assertEqual(summary(rows)["always 50%"], 0.25)
        self.assertEqual(summary(rows)["calibrated crowd"], 0)

    def test_rejects_bad_dates(self):
        with self.assertRaises(ValueError):
            run({"news": [], "questions": [q("x", "2030-01-02", "2030-01-02")]}, [Fixed("a", 0.5)])


if __name__ == "__main__":
    unittest.main()
