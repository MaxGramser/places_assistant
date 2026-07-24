"""Tests for const helpers."""

from __future__ import annotations

import unittest

from .hastubs import fake_hass, load_module

const = load_module("const")


class TestLanguage(unittest.TestCase):
    def test_resolve_language(self):
        self.assertEqual(const.resolve_language(fake_hass("nl")), "nl")
        self.assertEqual(const.resolve_language(fake_hass("nl-NL")), "nl")
        self.assertEqual(const.resolve_language(fake_hass("en")), "en")
        self.assertEqual(const.resolve_language(fake_hass("de")), "en")
        self.assertEqual(const.resolve_language(fake_hass("")), "en")

    def test_type_label(self):
        self.assertEqual(const.type_label("sight", "nl"), "Bezienswaardigheid")
        self.assertEqual(const.type_label("sight", "en"), "Sight")
        self.assertEqual(const.type_label("sight", "xx"), "Sight")
        self.assertEqual(const.type_label("bogus", "en"), "bogus")

    def test_shared_text(self):
        self.assertIn("niet gevonden", const.shared_text(fake_hass("nl"), "place_not_found", id="x"))
        self.assertIn("not found", const.shared_text(fake_hass("en"), "place_not_found", id="x"))


class TestGmapsLink(unittest.TestCase):
    def test_prefers_original_url(self):
        place = {"gmaps_url": "https://maps.app.goo.gl/x", "latitude": 1, "longitude": 2}
        self.assertEqual(const.gmaps_link(place), "https://maps.app.goo.gl/x")

    def test_coords(self):
        place = {"gmaps_url": "", "latitude": 41.89, "longitude": 12.49}
        self.assertIn("query=41.89,12.49", const.gmaps_link(place))

    def test_name_fallback(self):
        place = {"gmaps_url": "", "latitude": None, "longitude": None, "name": "Bar X"}
        self.assertIn("query=Bar+X", const.gmaps_link(place))


if __name__ == "__main__":
    unittest.main()
