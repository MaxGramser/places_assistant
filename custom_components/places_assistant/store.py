"""Persistent storage and place/list model for Places Assistant."""

from __future__ import annotations

import re
import unicodedata
import uuid
from datetime import date
from typing import Any

from homeassistant.core import HomeAssistant
from homeassistant.helpers.storage import Store

from homeassistant.util import dt as dt_util

from .const import (
    DEFAULT_TYPE,
    GEO_AUTO,
    GEO_GMAPS,
    GEO_MANUAL,
    LIST_COLORS,
    MAX_PRICE,
    MAX_RATING,
    PLACE_TYPES,
    STORAGE_KEY,
    STORAGE_VERSION,
)

# Free-form single-line text fields on a place.
TEXT_FIELDS = ("address", "website", "phone", "photo", "gmaps_url")
# Free-form multi-line text fields.
LONG_TEXT_FIELDS = ("notes",)

_GEO_SOURCES = (GEO_AUTO, GEO_MANUAL, GEO_GMAPS)


def parse_date(value: Any) -> date | None:
    """Parse an ISO date string, returning None on anything invalid."""
    if isinstance(value, date):
        return value
    if not value or not isinstance(value, str):
        return None
    try:
        return date.fromisoformat(value[:10])
    except ValueError:
        return None


def normalize_tags(value: Any) -> list[str]:
    """Normalise tags: lowercase, trimmed, de-duplicated, order kept."""
    if isinstance(value, str):
        value = re.split(r"[,\n]", value)
    if not isinstance(value, (list, tuple)):
        return []
    seen: set[str] = set()
    tags: list[str] = []
    for raw in value:
        tag = re.sub(r"\s+", " ", str(raw or "").strip().lower())
        if tag and tag not in seen:
            seen.add(tag)
            tags.append(tag)
    return tags


def slugify(name: str) -> str:
    """ASCII slug used in the geo_location source name for a list."""
    text = unicodedata.normalize("NFKD", str(name or ""))
    text = text.encode("ascii", "ignore").decode("ascii").lower()
    slug = re.sub(r"[^a-z0-9]+", "_", text).strip("_")
    return slug or "list"


def normalize_trip(value: Any) -> dict[str, str] | None:
    """Normalise a trip into {"start", "end"} ISO dates, or None."""
    if not isinstance(value, dict):
        return None
    start = parse_date(value.get("start"))
    end = parse_date(value.get("end"))
    if start is None and end is None:
        return None
    if start is None:
        start = end
    if end is None:
        end = start
    if end < start:
        start, end = end, start
    return {"start": start.isoformat(), "end": end.isoformat()}


def visited_persons(place: dict[str, Any]) -> list[str]:
    """Person entity ids that have at least one visit, insertion order."""
    seen: list[str] = []
    for visit in place.get("visits") or []:
        person = visit.get("person")
        if person and person not in seen:
            seen.append(person)
    return seen


def rating_average(place: dict[str, Any]) -> float | None:
    """Average star rating across all visits that carry one."""
    ratings = [
        v["rating"]
        for v in place.get("visits") or []
        if isinstance(v.get("rating"), (int, float)) and v["rating"]
    ]
    if not ratings:
        return None
    return round(sum(ratings) / len(ratings), 1)


def trip_state(trip: dict[str, str] | None, today: date) -> dict[str, Any] | None:
    """Days-until/active enrichment for a list's trip, or None."""
    if not trip:
        return None
    start = parse_date(trip.get("start"))
    end = parse_date(trip.get("end"))
    if start is None or end is None:
        return None
    return {
        "start": start.isoformat(),
        "end": end.isoformat(),
        "days_until": (start - today).days,
        "active": start <= today <= end,
        "past": today > end,
    }


class PlacesStore:
    """All Places Assistant data behind HA's Store helper."""

    def __init__(self, hass: HomeAssistant) -> None:
        self._store: Store = Store(hass, STORAGE_VERSION, STORAGE_KEY)
        self.places: dict[str, dict[str, Any]] = {}
        self.lists: dict[str, dict[str, Any]] = {}
        # [{"person_entity": "person.max", "notify_service": "notify.x",
        #   "enabled": True, "proximity": True}]
        self.household: list[dict[str, Any]] = []
        self.meta: dict[str, Any] = {}

    async def async_load(self) -> None:
        data = await self._store.async_load() or {}
        self.places = data.get("places") or {}
        self.lists = data.get("lists") or {}
        self.household = data.get("household") or []
        self.meta = data.get("meta") or {}

    async def async_save(self) -> None:
        await self._store.async_save(
            {
                "places": self.places,
                "lists": self.lists,
                "household": self.household,
                "meta": self.meta,
            }
        )

    # ------------------------------------------------------------ place CRUD
    def build_place(
        self, data: dict[str, Any], place_id: str | None = None
    ) -> dict[str, Any]:
        """Validate/normalise raw input into a place dict."""
        now = dt_util.now().isoformat(timespec="seconds")
        place: dict[str, Any] = {
            "id": place_id or uuid.uuid4().hex[:12],
            "name": str(data.get("name") or "").strip(),
            "type": self._type(data.get("type")),
            "lists": self._list_ids(data.get("lists")),
            "tags": normalize_tags(data.get("tags")),
            "latitude": _float_or_none(data.get("latitude")),
            "longitude": _float_or_none(data.get("longitude")),
            "geo_source": None,
            "price": _clamp_int(data.get("price"), 0, MAX_PRICE),
            "favorite": bool(data.get("favorite", False)),
            "show_on_map": bool(data.get("show_on_map", True)),
            "visits": [],
            "added_by": data.get("added_by"),
            "added_by_name": data.get("added_by_name"),
            "created": now,
            "updated": now,
        }
        for field in TEXT_FIELDS + LONG_TEXT_FIELDS:
            place[field] = str(data.get(field) or "").strip()
        if place["latitude"] is not None and place["longitude"] is not None:
            source = data.get("geo_source")
            place["geo_source"] = source if source in _GEO_SOURCES else GEO_MANUAL
        return place

    def add_place(self, place: dict[str, Any]) -> None:
        self.places[place["id"]] = place

    def update_place(
        self, place_id: str, changes: dict[str, Any]
    ) -> dict[str, Any] | None:
        place = self.places.get(place_id)
        if place is None:
            return None
        if "name" in changes:
            name = str(changes["name"] or "").strip()
            if name:
                place["name"] = name
        if "type" in changes:
            place["type"] = self._type(changes["type"])
        if "lists" in changes:
            place["lists"] = self._list_ids(changes["lists"])
        if "tags" in changes:
            place["tags"] = normalize_tags(changes["tags"])
        if "address" in changes:
            new_addr = str(changes["address"] or "").strip()
            if new_addr != place.get("address") and place.get("geo_source") == GEO_AUTO:
                # The address changed under auto-derived coordinates: drop
                # them so the next auto-geocode pass recomputes the pin.
                place["latitude"] = place["longitude"] = None
                place["geo_source"] = None
            place["address"] = new_addr
        if "latitude" in changes or "longitude" in changes:
            lat = _float_or_none(changes.get("latitude", place.get("latitude")))
            lon = _float_or_none(changes.get("longitude", place.get("longitude")))
            place["latitude"], place["longitude"] = lat, lon
            source = changes.get("geo_source")
            if source not in _GEO_SOURCES:
                source = GEO_MANUAL
            place["geo_source"] = source if lat is not None and lon is not None else None
        if "price" in changes:
            place["price"] = _clamp_int(changes["price"], 0, MAX_PRICE)
        if "favorite" in changes:
            place["favorite"] = bool(changes["favorite"])
        if "show_on_map" in changes:
            place["show_on_map"] = bool(changes["show_on_map"])
        for field in TEXT_FIELDS + LONG_TEXT_FIELDS:
            if field in changes and field != "address":
                place[field] = str(changes[field] or "").strip()
        place["updated"] = dt_util.now().isoformat(timespec="seconds")
        return place

    def remove_place(self, place_id: str) -> dict[str, Any] | None:
        return self.places.pop(place_id, None)

    # ---------------------------------------------------------------- visits
    def add_visits(
        self,
        place_id: str,
        persons: list[str],
        visit_date: Any = None,
        ratings: dict[str, Any] | None = None,
        note: str = "",
        by: str | None = None,
        by_name: str | None = None,
    ) -> list[dict[str, Any]] | None:
        """Record a visit for one or more household members.

        One row per person so "who has been where" stays a flat query;
        ``ratings`` maps person entity → stars for that same outing.
        """
        place = self.places.get(place_id)
        if place is None:
            return None
        when = parse_date(visit_date)
        now = dt_util.now().isoformat(timespec="seconds")
        added: list[dict[str, Any]] = []
        for person in persons or []:
            person = str(person or "").strip()
            if not person:
                continue
            visit = {
                "id": uuid.uuid4().hex[:8],
                "person": person,
                "date": when.isoformat() if when else None,
                "rating": _rating_or_none((ratings or {}).get(person)),
                "note": str(note or "").strip(),
                "by": by,
                "by_name": by_name,
                "ts": now,
            }
            place.setdefault("visits", []).append(visit)
            added.append(visit)
        if added:
            place["updated"] = now
        return added

    def remove_visit(self, place_id: str, visit_id: str) -> dict[str, Any] | None:
        place = self.places.get(place_id)
        if place is None:
            return None
        visits = place.get("visits") or []
        for idx, visit in enumerate(visits):
            if visit.get("id") == visit_id:
                place["updated"] = dt_util.now().isoformat(timespec="seconds")
                return visits.pop(idx)
        return None

    # ----------------------------------------------------------------- lists
    def build_list(
        self, data: dict[str, Any], list_id: str | None = None
    ) -> dict[str, Any]:
        now = dt_util.now().isoformat(timespec="seconds")
        name = str(data.get("name") or "").strip()
        color = str(data.get("color") or "").strip().lower()
        if not re.fullmatch(r"#[0-9a-f]{6}", color):
            color = LIST_COLORS[len(self.lists) % len(LIST_COLORS)]
        return {
            "id": list_id or uuid.uuid4().hex[:12],
            "name": name,
            "slug": self._unique_slug(slugify(name)),
            "icon": str(data.get("icon") or "").strip() or "mdi:map-marker-multiple",
            "color": color,
            "show_on_map": bool(data.get("show_on_map", True)),
            "trip": normalize_trip(data.get("trip")),
            "created": now,
            "updated": now,
        }

    def add_list(self, lst: dict[str, Any]) -> None:
        self.lists[lst["id"]] = lst

    def update_list(
        self, list_id: str, changes: dict[str, Any]
    ) -> dict[str, Any] | None:
        lst = self.lists.get(list_id)
        if lst is None:
            return None
        if "name" in changes:
            name = str(changes["name"] or "").strip()
            if name:
                # The slug (and thus the map source) intentionally stays
                # stable on rename so existing map cards keep working.
                lst["name"] = name
        if "icon" in changes:
            lst["icon"] = str(changes["icon"] or "").strip() or "mdi:map-marker-multiple"
        if "color" in changes:
            color = str(changes["color"] or "").strip().lower()
            if re.fullmatch(r"#[0-9a-f]{6}", color):
                lst["color"] = color
        if "show_on_map" in changes:
            lst["show_on_map"] = bool(changes["show_on_map"])
        if "trip" in changes:
            lst["trip"] = normalize_trip(changes["trip"])
        lst["updated"] = dt_util.now().isoformat(timespec="seconds")
        return lst

    def remove_list(self, list_id: str) -> dict[str, Any] | None:
        lst = self.lists.pop(list_id, None)
        if lst is None:
            return None
        for place in self.places.values():
            if list_id in (place.get("lists") or []):
                place["lists"] = [x for x in place["lists"] if x != list_id]
        return lst

    # ------------------------------------------------------------- household
    def set_household(self, household: list[dict[str, Any]]) -> None:
        clean: list[dict[str, Any]] = []
        for row in household or []:
            entity = str(row.get("person_entity") or "").strip()
            if not entity.startswith("person."):
                continue
            clean.append(
                {
                    "person_entity": entity,
                    "notify_service": str(row.get("notify_service") or "").strip(),
                    "enabled": bool(row.get("enabled", True)),
                    "proximity": bool(row.get("proximity", True)),
                }
            )
        self.household = clean

    # --------------------------------------------------------------- queries
    def all_tags(self) -> dict[str, int]:
        """Every tag in use with its usage count (autocomplete source)."""
        counts: dict[str, int] = {}
        for place in self.places.values():
            for tag in place.get("tags") or []:
                counts[tag] = counts.get(tag, 0) + 1
        return dict(sorted(counts.items(), key=lambda kv: (-kv[1], kv[0])))

    def todo_places(self) -> list[dict[str, Any]]:
        """Places nobody has visited yet."""
        return [p for p in self.places.values() if not visited_persons(p)]

    def next_trip(self, today: date) -> dict[str, Any] | None:
        """The active trip, else the nearest upcoming one (enriched list)."""
        best: tuple | None = None
        for lst in self.lists.values():
            state = trip_state(lst.get("trip"), today)
            if state is None or state["past"]:
                continue
            # Active trips sort before upcoming ones, then by start date.
            key = (0 if state["active"] else 1, state["start"], lst["name"].lower())
            if best is None or key < best[0]:
                best = (key, lst, state)
        if best is None:
            return None
        return {**best[1], "trip_state": best[2]}

    # -------------------------------------------------------------- helpers
    @staticmethod
    def _type(value: Any) -> str:
        return value if value in PLACE_TYPES else DEFAULT_TYPE

    def _list_ids(self, value: Any) -> list[str]:
        if not isinstance(value, (list, tuple)):
            return []
        seen: set[str] = set()
        ids: list[str] = []
        for raw in value:
            list_id = str(raw or "").strip()
            if list_id and list_id in self.lists and list_id not in seen:
                seen.add(list_id)
                ids.append(list_id)
        return ids

    def _unique_slug(self, slug: str) -> str:
        existing = {lst.get("slug") for lst in self.lists.values()}
        if slug not in existing:
            return slug
        n = 2
        while f"{slug}_{n}" in existing:
            n += 1
        return f"{slug}_{n}"


def _float_or_none(value: Any) -> float | None:
    try:
        if value is None or value == "":
            return None
        return float(value)
    except (TypeError, ValueError):
        return None


def _clamp_int(value: Any, low: int, high: int) -> int:
    try:
        return max(low, min(high, int(value)))
    except (TypeError, ValueError):
        return low


def _rating_or_none(value: Any) -> int | None:
    try:
        rating = int(value)
    except (TypeError, ValueError):
        return None
    return rating if 1 <= rating <= MAX_RATING else None
