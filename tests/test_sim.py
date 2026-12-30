import argparse
import os
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "scripts"))
from lookup import holds  # noqa: E402
from sim import Sim  # noqa: E402


def world(**more):
    meter = {"name": "Sold", "unit": "boxes", "min": 0, "now": 20, "target": 60, "max": 100}
    return {"meters": [meter], "cast": [], "things": [], "unknowns": [], "t": 0, "total": 8, **more}


class SimTest(unittest.TestCase):
    def setUp(self):
        self.home = tempfile.TemporaryDirectory()
        self.addCleanup(self.home.cleanup)
        self.sim = Sim(argparse.Namespace(url="", model=""), None, None, self.home.name)

    def test_a_state_comes_back_as_it_left(self):
        self.assertEqual(self.sim.unseal(self.sim.seal(world())), world())

    def test_a_state_changed_on_the_way_is_refused(self):
        x = self.sim.seal(world())
        x["state"] = x["state"].replace('"now":20', '"now":60')
        with self.assertRaises(ValueError):
            self.sim.unseal(x)

    def test_unknowns_fall_within_the_time_left(self):
        s = world(t=3, unknowns=[{"what": "rain", "chance": 40, "day": 30}])
        self.sim.sound(s)
        self.assertEqual(s["unknowns"][0]["day"], 8)
        self.assertIsNone(s["unknowns"][0]["came"])

    def test_a_goal_can_be_to_bring_something_down(self):
        s = world(meters=[{"name": "Debt", "unit": "", "min": 0, "now": 50, "target": 10, "max": 50}])
        self.sim.sound(s)
        self.assertFalse(self.sim.reached(s))
        self.assertTrue(self.sim.reached(s, 5))

    def test_a_place_does_not_get_crowded(self):
        s = world()
        for i in range(12):
            self.sim.shape(s, [{"op": "make", "name": f"tree {i}", "form": f"form {i}", "place": "door", "label": "", "emoji": "x"}])
        self.assertEqual(len(s["things"]), 7)
        self.assertEqual({x["emoji"] for x in s["things"]}, {"✨"})

    def test_a_fact_needs_its_words_and_numbers_on_the_page(self):
        page = {"title": "Stalls", "date": "2026-01-01", "shown": "A stall at the fair sold 60 boxes in one weekend."}
        x = {"quote": "sold 60 boxes in one weekend"}
        self.assertTrue(holds(x, page, "It sold 60 boxes."))
        self.assertFalse(holds(x, page, "It sold 600 boxes."))
        self.assertFalse(holds({"quote": "sold out within an hour"}, page, "It sold out."))


if __name__ == "__main__":
    unittest.main()
