import gzip
import json
import os
import tempfile
import unittest
from unittest import mock

from mirror import roles
from mirror.crowd import interval, replay
from mirror.data import load
from mirror.news import parse_day
from mirror.prompts import describe

DATA = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "data")


def q(id, asked, resolved, outcome=1, **more):
    return dict(id=id, text=id + "?", asked=asked, resolved=resolved, outcome=outcome, **more)


class DataTest(unittest.TestCase):
    def save(self, row):
        path = os.path.join(tempfile.mkdtemp(), "x.jsonl.gz")
        with gzip.open(path, "wt") as f:
            f.write(json.dumps(row) + "\n")
        return path

    def test_rejects_news_from_the_future(self):
        bad = q("a", "2030-01-02", "2030-01-05", news=[{"date": "2030-01-02", "text": "x"}])
        with self.assertRaises(ValueError):
            load(self.save(bad))

    def test_rejects_question_settled_before_it_was_asked(self):
        with self.assertRaises(ValueError):
            load(self.save(q("a", "2030-01-02", "2030-01-02", news=[])))

    def test_released_split(self):
        """Loading runs the date checks on every row. Nothing learned from may settle inside the test period."""
        train, test = load(f"{DATA}/train.jsonl.gz"), load(f"{DATA}/test.jsonl.gz")
        self.assertLess(max(r["resolved"] for r in train), min(r["asked"] for r in test))
        ids = [r["id"] for r in train + test]
        self.assertEqual(len(ids), len(set(ids)))


class PromptTest(unittest.TestCase):
    def test_price_and_answer_are_hidden(self):
        text = describe(q("a", "2030-01-02", "2031-07-09", market=0.8765, news=[]))
        self.assertNotIn("8765", text)
        self.assertNotIn("2031-07-09", text)


class NewsTest(unittest.TestCase):
    def test_reads_a_day_page(self):
        text = "'''Politics and elections'''\n*[[Somewhere]]\n**A vote is held in [[Somewhere|the country]]. [https://example.org/a (Example)]\n"
        items = parse_day(text, "2030-01-01")
        self.assertEqual(len(items), 1)
        self.assertIn("A vote is held in the country", items[0]["text"])
        self.assertEqual(items[0]["date"], "2030-01-01")


class CrowdTest(unittest.TestCase):
    def test_weights_use_only_settled_questions(self):
        qs = [q("a", "2030-01-01", "2030-03-01"), q("b", "2030-02-01", "2030-04-01"), q("c", "2030-05-01", "2030-06-01")]
        rows = replay(qs, {"good": dict(a=.9, b=.9, c=.9), "bad": dict(a=.1, b=.1, c=.1)})
        self.assertEqual(rows[1]["weights"], {"good": .5, "bad": .5})
        self.assertGreater(rows[2]["weights"]["good"], .7)

    def test_interval_covers_a_constant_gap(self):
        mean, low, high = interval([(.3, .2)] * 10, list("aabbccddee"))
        self.assertAlmostEqual(mean, .1)
        self.assertAlmostEqual(low, .1)
        self.assertAlmostEqual(high, .1)


class RolesTest(unittest.TestCase):
    def test_two_rounds_and_invented_citations_dropped(self):
        seen = []

        def fake(messages, seed=0):
            seen.append(messages)
            return json.dumps({"chain": [{"because": "x", "news": [1, 9], "so": "y"}],
                               "probability": 0.7 if len(messages) == 2 else 1.0, "summary": "s"})

        with mock.patch.object(roles, "ask", fake):
            out = roles.discuss(q("a", "2030-01-02", "2030-01-05", news=[{"date": "2030-01-01", "text": "n"}]))
        self.assertEqual(len(seen), 2 * len(roles.ROLES))
        self.assertEqual(out["insider"]["first"]["chain"][0]["news"], [1])
        self.assertEqual(out["insider"]["second"]["probability"], .99)

    def test_time_left_is_counted_for_the_agents(self):
        said = roles.days_left({"asked": "2026-12-27", "closes": "2027-01-31"})
        self.assertIn("35 days", said)
        self.assertEqual(roles.days_left({"asked": "2026-12-27", "closes": ""}), "")

    def test_unusable_answers_are_marked(self):
        with mock.patch.object(roles, "ask", lambda m, seed=0: "no idea"):
            self.assertTrue(roles.answer([], 0)["failed"])


if __name__ == "__main__":
    unittest.main()
