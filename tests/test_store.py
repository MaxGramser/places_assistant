"""Tests for the place/list/visit store logic."""

from __future__ import annotations

import unittest
from datetime import date

from .hastubs import fake_hass, load_module

store_mod = load_module("store")
const = load_module("const")


def make_store():
    return store_mod.PlacesStore(fake_hass())


class TestNormalizers(unittest.TestCase):
    def test_normalize_tags(self):
        self.assertEqual(
            store_mod.normalize_tags(["Mexicaans", " terras ", "mexicaans", ""]),
            ["mexicaans", "terras"],
        )
        self.assertEqual(
            store_mod.normalize_tags("sushi, Cheap  Eats\nsushi"),
            ["sushi", "cheap eats"],
        )
        self.assertEqual(store_mod.normalize_tags(None), [])
        self.assertEqual(store_mod.normalize_tags(42), [])

    def test_slugify(self):
        self.assertEqual(store_mod.slugify("Rome 2026"), "rome_2026")
        self.assertEqual(store_mod.slugify("Café & Bars!"), "cafe_bars")
        self.assertEqual(store_mod.slugify("日本"), "list")
        self.assertEqual(store_mod.slugify(""), "list")

    def test_normalize_trip(self):
        self.assertIsNone(store_mod.normalize_trip(None))
        self.assertIsNone(store_mod.normalize_trip({"start": "", "end": None}))
        trip = store_mod.normalize_trip({"start": "2026-09-16", "end": "2026-09-10"})
        self.assertEqual(trip, {"start": "2026-09-10", "end": "2026-09-16"})
        one = store_mod.normalize_trip({"start": "2026-09-10"})
        self.assertEqual(one["end"], "2026-09-10")

    def test_trip_state(self):
        today = date(2026, 9, 12)
        state = store_mod.trip_state({"start": "2026-09-10", "end": "2026-09-16"}, today)
        self.assertTrue(state["active"])
        self.assertFalse(state["past"])
        upcoming = store_mod.trip_state({"start": "2026-09-20", "end": "2026-09-22"}, today)
        self.assertEqual(upcoming["days_until"], 8)
        past = store_mod.trip_state({"start": "2026-01-01", "end": "2026-01-05"}, today)
        self.assertTrue(past["past"])


class TestPlaces(unittest.TestCase):
    def test_build_place_defaults(self):
        s = make_store()
        p = s.build_place({"name": "  Taqueria  ", "type": "nonsense", "price": 99})
        self.assertEqual(p["name"], "Taqueria")
        self.assertEqual(p["type"], const.DEFAULT_TYPE)
        self.assertEqual(p["price"], const.MAX_PRICE)
        self.assertIsNone(p["geo_source"])
        self.assertEqual(p["visits"], [])
        self.assertTrue(p["show_on_map"])

    def test_build_place_coords_and_source(self):
        s = make_store()
        p = s.build_place({"name": "X", "latitude": 41.9, "longitude": 12.5})
        self.assertEqual(p["geo_source"], const.GEO_MANUAL)
        p2 = s.build_place(
            {"name": "Y", "latitude": 1, "longitude": 2, "geo_source": const.GEO_GMAPS}
        )
        self.assertEqual(p2["geo_source"], const.GEO_GMAPS)

    def test_lists_membership_validated(self):
        s = make_store()
        lst = s.build_list({"name": "Rome"})
        s.add_list(lst)
        p = s.build_place({"name": "X", "lists": [lst["id"], "bogus", lst["id"]]})
        self.assertEqual(p["lists"], [lst["id"]])

    def test_update_address_resets_auto_coords(self):
        s = make_store()
        p = s.build_place({"name": "X", "address": "Straat 1"})
        s.add_place(p)
        p["latitude"], p["longitude"] = 1.0, 2.0
        p["geo_source"] = const.GEO_AUTO
        s.update_place(p["id"], {"address": "Straat 2"})
        self.assertIsNone(p["latitude"])
        self.assertIsNone(p["geo_source"])
        # Manual coordinates survive an address edit.
        p["latitude"], p["longitude"] = 1.0, 2.0
        p["geo_source"] = const.GEO_MANUAL
        s.update_place(p["id"], {"address": "Straat 3"})
        self.assertEqual(p["latitude"], 1.0)

    def test_update_unknown_place(self):
        s = make_store()
        self.assertIsNone(s.update_place("nope", {"name": "X"}))
        self.assertIsNone(s.remove_place("nope"))


class TestVisits(unittest.TestCase):
    def test_add_visits_multi_person(self):
        s = make_store()
        p = s.build_place({"name": "X"})
        s.add_place(p)
        visits = s.add_visits(
            p["id"],
            ["person.max", "person.bodil", "", "person.max"],
            visit_date="2026-07-20",
            ratings={"person.max": 5, "person.bodil": 99},
            note="top",
            by="uid",
            by_name="Max",
        )
        self.assertEqual(len(visits), 3)  # empty one dropped, dup allowed
        self.assertEqual(visits[0]["rating"], 5)
        self.assertIsNone(visits[1]["rating"])  # 99 out of range
        self.assertEqual(store_mod.visited_persons(p), ["person.max", "person.bodil"])
        self.assertEqual(store_mod.rating_average(p), 5.0)

    def test_rating_average_mixed(self):
        s = make_store()
        p = s.build_place({"name": "X"})
        s.add_place(p)
        s.add_visits(p["id"], ["person.a"], ratings={"person.a": 4})
        s.add_visits(p["id"], ["person.b"], ratings={"person.b": 5})
        s.add_visits(p["id"], ["person.c"])  # no rating
        self.assertEqual(store_mod.rating_average(p), 4.5)

    def test_remove_visit(self):
        s = make_store()
        p = s.build_place({"name": "X"})
        s.add_place(p)
        visits = s.add_visits(p["id"], ["person.a"])
        removed = s.remove_visit(p["id"], visits[0]["id"])
        self.assertEqual(removed["person"], "person.a")
        self.assertEqual(p["visits"], [])
        self.assertIsNone(s.remove_visit(p["id"], "bogus"))
        self.assertIsNone(s.remove_visit("bogus", "bogus"))

    def test_todo_places(self):
        s = make_store()
        a = s.build_place({"name": "A"})
        b = s.build_place({"name": "B"})
        s.add_place(a)
        s.add_place(b)
        s.add_visits(a["id"], ["person.max"])
        todo = s.todo_places()
        self.assertEqual([p["name"] for p in todo], ["B"])


class TestLists(unittest.TestCase):
    def test_slug_unique(self):
        s = make_store()
        l1 = s.build_list({"name": "Rome"})
        s.add_list(l1)
        l2 = s.build_list({"name": "Rome"})
        s.add_list(l2)
        self.assertEqual(l1["slug"], "rome")
        self.assertEqual(l2["slug"], "rome_2")

    def test_color_validation_and_rotation(self):
        s = make_store()
        bad = s.build_list({"name": "A", "color": "purple"})
        self.assertRegex(bad["color"], r"^#[0-9a-f]{6}$")
        good = s.build_list({"name": "B", "color": "#ABCDEF"})
        self.assertEqual(good["color"], "#abcdef")

    def test_rename_keeps_slug(self):
        s = make_store()
        lst = s.build_list({"name": "Rome"})
        s.add_list(lst)
        s.update_list(lst["id"], {"name": "Roma!"})
        self.assertEqual(lst["name"], "Roma!")
        self.assertEqual(lst["slug"], "rome")

    def test_remove_list_strips_membership(self):
        s = make_store()
        lst = s.build_list({"name": "Rome"})
        s.add_list(lst)
        p = s.build_place({"name": "X", "lists": [lst["id"]]})
        s.add_place(p)
        s.remove_list(lst["id"])
        self.assertEqual(p["lists"], [])
        self.assertIsNone(s.remove_list("bogus"))

    def test_next_trip_prefers_active(self):
        s = make_store()
        soon = s.build_list({"name": "Soon", "trip": {"start": "2026-09-20", "end": "2026-09-22"}})
        active = s.build_list({"name": "Active", "trip": {"start": "2026-09-10", "end": "2026-09-16"}})
        past = s.build_list({"name": "Past", "trip": {"start": "2026-01-01", "end": "2026-01-02"}})
        for lst in (soon, active, past):
            s.add_list(lst)
        nxt = s.next_trip(date(2026, 9, 12))
        self.assertEqual(nxt["name"], "Active")
        nxt2 = s.next_trip(date(2026, 9, 18))
        self.assertEqual(nxt2["name"], "Soon")
        self.assertIsNone(s.next_trip(date(2027, 1, 1)))


class TestHouseholdAndTags(unittest.TestCase):
    def test_set_household_filters(self):
        s = make_store()
        s.set_household([
            {"person_entity": "person.max", "notify_service": "notify.x"},
            {"person_entity": "light.nope", "notify_service": "notify.y"},
            {"person_entity": "person.b", "enabled": False, "proximity": False},
        ])
        self.assertEqual(len(s.household), 2)
        self.assertTrue(s.household[0]["proximity"])
        self.assertFalse(s.household[1]["enabled"])

    def test_all_tags_sorted_by_count(self):
        s = make_store()
        for name, tags in (("A", ["x", "y"]), ("B", ["x"]), ("C", ["x", "z"])):
            p = s.build_place({"name": name, "tags": tags})
            s.add_place(p)
        tags = s.all_tags()
        self.assertEqual(list(tags), ["x", "y", "z"])
        self.assertEqual(tags["x"], 3)


if __name__ == "__main__":
    unittest.main()
