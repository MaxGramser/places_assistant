"""Tests for Google Maps URL parsing and Takeout import parsing."""

from __future__ import annotations

import unittest

from .hastubs import load_module

gmaps = load_module("gmaps")


class TestParseGmapsUrl(unittest.TestCase):
    def test_place_url_with_bang_coords(self):
        url = ("https://www.google.com/maps/place/Colosseum/@41.8902102,12.4900422,17z/"
               "data=!3m1!4b1!4m6!3m5!1s0x132f61b6:0x28f1c8!8m2!3d41.8902102!4d12.4922309!16zL20")
        res = gmaps.parse_gmaps_url(url)
        self.assertEqual(res["name"], "Colosseum")
        self.assertAlmostEqual(res["latitude"], 41.8902102)
        self.assertAlmostEqual(res["longitude"], 12.4922309)  # !4d wins over @

    def test_place_name_decoding(self):
        url = "https://www.google.com/maps/place/Caf%C3%A9+De+Klos/@52.36,4.88,17z/"
        res = gmaps.parse_gmaps_url(url)
        self.assertEqual(res["name"], "Café De Klos")
        self.assertAlmostEqual(res["latitude"], 52.36)

    def test_q_param_coords(self):
        res = gmaps.parse_gmaps_url("https://maps.google.com/?q=52.370,4.895")
        self.assertAlmostEqual(res["latitude"], 52.370)
        self.assertAlmostEqual(res["longitude"], 4.895)

    def test_q_param_text(self):
        res = gmaps.parse_gmaps_url("https://maps.google.com/?q=Pizzeria+Roma")
        self.assertIsNone(res["latitude"])
        self.assertEqual(res["name"], "Pizzeria Roma")
        self.assertEqual(res["query"], "Pizzeria Roma")

    def test_search_path_coords(self):
        res = gmaps.parse_gmaps_url("https://www.google.com/maps/search/41.9009,12.4833")
        self.assertAlmostEqual(res["latitude"], 41.9009)

    def test_api1_query(self):
        res = gmaps.parse_gmaps_url(
            "https://www.google.com/maps/search/?api=1&query=41.89,12.49")
        self.assertAlmostEqual(res["latitude"], 41.89)

    def test_invalid_coords_rejected(self):
        res = gmaps.parse_gmaps_url("https://maps.google.com/?q=999,999")
        self.assertIsNone(res["latitude"])

    def test_empty(self):
        res = gmaps.parse_gmaps_url("")
        self.assertIsNone(res["latitude"])
        self.assertEqual(res["name"], "")


class TestTakeoutCsv(unittest.TestCase):
    def test_basic_csv(self):
        csv = ('Title,Note,URL\n'
               '"Pizzeria da Remo","lekker","https://www.google.com/maps/place/Remo/data=!4m2"\n'
               '"Trevi","","https://www.google.com/maps/search/41.9009,12.4833"\n')
        out = gmaps.parse_takeout(csv)
        self.assertEqual(len(out), 2)
        remo = out[0]
        self.assertEqual(remo["name"], "Pizzeria da Remo")
        self.assertIsNone(remo["latitude"])
        self.assertEqual(remo["notes"], "lekker")
        self.assertTrue(remo["query"])
        self.assertAlmostEqual(out[1]["latitude"], 41.9009)

    def test_dutch_headers(self):
        csv = 'Titel,Opmerking,URL\n"Bar X","top","https://maps.google.com/?q=52.1,4.1"\n'
        out = gmaps.parse_takeout(csv)
        self.assertEqual(out[0]["name"], "Bar X")
        self.assertEqual(out[0]["notes"], "top")
        self.assertAlmostEqual(out[0]["latitude"], 52.1)

    def test_headerless_garbage(self):
        self.assertEqual(gmaps.parse_takeout("foo,bar\n1,2\n"), [])
        self.assertEqual(gmaps.parse_takeout(""), [])


class TestTakeoutJson(unittest.TestCase):
    def test_geojson_geometry(self):
        text = ('{"type":"FeatureCollection","features":[{"geometry":{"coordinates":'
                '[12.49,41.89],"type":"Point"},"properties":{"google_maps_url":"http://x",'
                '"location":{"address":"Piazza","name":"Forum"}},"type":"Feature"}]}')
        out = gmaps.parse_takeout(text)
        self.assertEqual(len(out), 1)
        self.assertEqual(out[0]["name"], "Forum")
        self.assertAlmostEqual(out[0]["latitude"], 41.89)
        self.assertAlmostEqual(out[0]["longitude"], 12.49)
        self.assertEqual(out[0]["address"], "Piazza")

    def test_geo_coordinates_fallback(self):
        text = ('{"features":[{"properties":{"location":{"name":"X",'
                '"geo_coordinates":{"latitude":52.3,"longitude":4.9}}}}]}')
        out = gmaps.parse_takeout(text)
        self.assertAlmostEqual(out[0]["latitude"], 52.3)

    def test_title_property(self):
        text = '{"features":[{"properties":{"Title":"Bar Y","google_maps_url":"http://x"}}]}'
        out = gmaps.parse_takeout(text)
        self.assertEqual(out[0]["name"], "Bar Y")
        self.assertTrue(out[0]["query"])

    def test_invalid_json(self):
        self.assertEqual(gmaps.parse_takeout("{broken"), [])
        self.assertEqual(gmaps.parse_takeout('{"features": "nope"}'), [])


class TestOsmPlaceType(unittest.TestCase):
    def test_confident_matches(self):
        cases = [
            (("amenity", "restaurant"), "restaurant"),
            (("amenity", "fast_food"), "restaurant"),
            (("amenity", "cafe"), "cafe_bar"),
            (("amenity", "pub"), "cafe_bar"),
            (("amenity", "cinema"), "activity"),
            (("amenity", "place_of_worship"), "sight"),
            (("tourism", "museum"), "sight"),
            (("tourism", "hotel"), "hotel"),
            (("tourism", "zoo"), "activity"),
            (("shop", "bakery"), "shop"),
            (("shop", "anything_at_all"), "shop"),
            (("leisure", "park"), "nature"),
            (("leisure", "sports_centre"), "activity"),
            (("natural", "beach"), "nature"),
            (("historic", "castle"), "sight"),
            (("boundary", "protected_area"), "nature"),
        ]
        for (cat, typ), want in cases:
            self.assertEqual(gmaps.osm_place_type(cat, typ), want, f"{cat}/{typ}")

    def test_unknown_gives_none(self):
        self.assertIsNone(gmaps.osm_place_type("highway", "tertiary"))
        self.assertIsNone(gmaps.osm_place_type("place", "suburb"))
        self.assertIsNone(gmaps.osm_place_type("building", "yes"))
        self.assertIsNone(gmaps.osm_place_type("", ""))
        self.assertIsNone(gmaps.osm_place_type(None, None))


class TestComposeAddress(unittest.TestCase):
    def test_full_dutch_address_drops_country(self):
        self.assertEqual(
            gmaps.compose_address({
                "street": "Hobbemastraat 22", "postal_code": "1071 ZC",
                "city": "Amsterdam", "country": "Nederland",
            }),
            "Hobbemastraat 22, 1071 ZC Amsterdam",
        )

    def test_foreign_address_keeps_country(self):
        self.assertEqual(
            gmaps.compose_address({
                "street": "Rue de Rivoli", "city": "Paris", "country": "France",
            }),
            "Rue de Rivoli, Paris, France",
        )

    def test_partial_and_empty(self):
        self.assertEqual(gmaps.compose_address({"city": "Utrecht"}), "Utrecht")
        self.assertEqual(gmaps.compose_address({}), "")
        self.assertEqual(gmaps.compose_address(None), "")


class TestPageCoords(unittest.TestCase):
    def test_extracts_lat_lon(self):
        html = 'window.APP_INITIALIZATION_STATE=[[[2436.57475,4.8852188,52.3599976],null,[1024,768]]'
        self.assertEqual(gmaps.page_coords(html), (52.3599976, 4.8852188))

    def test_negative_coords(self):
        html = "APP_INITIALIZATION_STATE=[[[100.0,-73.9857,40.7484]"
        self.assertEqual(gmaps.page_coords(html), (40.7484, -73.9857))

    def test_missing_or_garbage(self):
        self.assertIsNone(gmaps.page_coords(""))
        self.assertIsNone(gmaps.page_coords("<html>consent wall</html>"))
        self.assertIsNone(gmaps.page_coords(None))


if __name__ == "__main__":
    unittest.main()
