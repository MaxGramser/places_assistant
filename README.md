# Places Assistant

A Home Assistant custom integration for keeping a **family database of places**: restaurants, sights, activities, nature spots — at home and on vacation. Everything lives in a beautiful full-page panel with its own map, and every list you create becomes a **toggleable layer on the native Home Assistant map**.

Built as the third member of the *Assistant* family, next to [Fridge Assistant](https://github.com/MaxGramser/fridge_assistant) and [People Assistant](https://github.com/MaxGramser/people_assistant).

## Features

- 🗂️ **Lists** — create as many as you like ("Rome 2026", "Restaurants", "Date nights"), each with its own color and icon. A place can be in multiple lists.
- 🗺️ **Map layers** — every list is a separate `geo_location` source (`places_<slug>`), so a map card shows exactly the layers you pick, and each list has a live on/off toggle:

  ```yaml
  type: map
  geo_location_sources:
    - places_rome_2026
    - places_restaurants
    - places_assistant   # places that are in no list
  ```

- ✅ **Visits per family member** — everyone checks off places for themselves (or for whoever was there), with optional date, star rating and note. Filter on "to do", "not me yet" and "visited".
- 🏷️ **Tags with autocomplete** — free-form tags ("mexican", "kid-friendly"), created on the fly, suggested from everything used before, filterable.
- 📍 **Paste a Google Maps link** — short links (`maps.app.goo.gl`) are resolved server-side; name and coordinates are extracted automatically.
- 📦 **Google Takeout import** — bulk-import your saved Google Maps lists (CSV or GeoJSON). Places without coordinates are geocoded in the background.
- ✈️ **Trips** — give a list travel dates: countdown banner in the panel, a `sensor` with days-to-go and a `calendar` entity with all trips.
- 📲 **Nearby notifications** — get a push when you're close to an unvisited saved place (per household member, with radius and cooldown settings; never fires while you're home).
- 🎲 **Pick for me** — a dice button picks a random place matching your current filters ("where shall we eat tonight?"). Also available as a service with response data for voice assistants.
- ⭐ Must-see favorites, price levels (€–€€€€), photos, websites, phone numbers, notes, "added by" attribution, bulk editing, and full nl/en localisation.

## Entities

| Entity | Description |
| --- | --- |
| `sensor.places_assistant_*` (places) | Total places, with per-type/per-list breakdown |
| `sensor.places_assistant_*` (still to visit) | Places nobody has visited yet |
| `sensor.places_assistant_*` (next trip) | Active or next upcoming trip with countdown attributes |
| `calendar.places_assistant_trips` | All-day events for every trip |
| `geo_location.*` | One pin per place per list, source `places_<list-slug>` |

## Services

| Service | Description |
| --- | --- |
| `places_assistant.add_place` | Add a place (name, type, tags, lists, address/coordinates, …) |
| `places_assistant.update_place` | Update fields of an existing place |
| `places_assistant.remove_place` | Delete a place |
| `places_assistant.mark_visited` | Check a place off for one or more household members |
| `places_assistant.pick_random` | Returns a random matching place (supports response data) |

Example — let your voice assistant answer "where shall we eat?":

```yaml
action: places_assistant.pick_random
data:
  place_type: restaurant
  only_unvisited: true
response_variable: pick
```

## Installation

1. Add this repository to HACS as a custom repository (category: integration), or copy `custom_components/places_assistant` into your `config/custom_components/`.
2. Restart Home Assistant.
3. Add the **Places Assistant** integration (Settings → Devices & services → Add integration).
4. Open the **Places** panel in the sidebar. Configure per-person push + nearby notifications via the ⚙️ in the panel.

## Configuration

Integration options (Settings → Devices & services → Places Assistant → Configure):

| Option | Default | Description |
| --- | --- | --- |
| Nearby notifications | on | Master switch for proximity pushes |
| Nearby radius | 250 m | How close before a notification fires |
| Repeat notification after | 18 h | Cooldown per person/place combination |
| Fallback notify service | — | Used when no per-person mapping is set |

## Privacy & external services

- Geocoding uses the free [OSM Nominatim](https://nominatim.org/) API (1 request/second, no key).
- Pasted `maps.app.goo.gl` links are resolved by following the redirect; nothing else is sent to Google.
- All data is stored locally in `.storage/places_assistant.data`.

## Development

```bash
python3 -m unittest discover -s tests -t .
```

The test suite runs without a Home Assistant install (see `tests/hastubs.py`).
