"""Runtime object: ties the store to options, geocoding and proximity pushes."""

from __future__ import annotations

import logging
from datetime import timedelta
from typing import Any

from homeassistant.config_entries import ConfigEntry
from homeassistant.core import Event, HomeAssistant, callback
from homeassistant.helpers.dispatcher import async_dispatcher_send
from homeassistant.helpers.event import async_track_state_change_event
from homeassistant.util import dt as dt_util
from homeassistant.util.location import distance

from .const import (
    CONF_FALLBACK_NOTIFY,
    CONF_PROXIMITY_COOLDOWN,
    CONF_PROXIMITY_ENABLED,
    CONF_PROXIMITY_RADIUS,
    DEFAULT_PROXIMITY_COOLDOWN,
    DEFAULT_PROXIMITY_ENABLED,
    DEFAULT_PROXIMITY_RADIUS,
    DOMAIN,
    EVENT_NEARBY,
    GEO_AUTO,
    SIGNAL_UPDATED,
    gmaps_link,
    localized,
    resolve_language,
    type_label,
)
from .geocode import GeocodeError, async_geocode
from .store import PlacesStore, visited_persons

_LOGGER = logging.getLogger(__name__)

DEFAULT_OPTIONS: dict[str, Any] = {
    CONF_PROXIMITY_ENABLED: DEFAULT_PROXIMITY_ENABLED,
    CONF_PROXIMITY_RADIUS: DEFAULT_PROXIMITY_RADIUS,
    CONF_PROXIMITY_COOLDOWN: DEFAULT_PROXIMITY_COOLDOWN,
    CONF_FALLBACK_NOTIFY: "",
}

# meta["nearby"] entries older than this are pruned on save.
_NEARBY_PRUNE = timedelta(days=14)


def get_options(entry: ConfigEntry) -> dict[str, Any]:
    """Merge saved options over defaults."""
    return {**DEFAULT_OPTIONS, **dict(entry.options)}


def get_runtime(hass: HomeAssistant) -> "PlacesRuntime | None":
    """Return the single active runtime, or None if not set up."""
    for value in hass.data.get(DOMAIN, {}).values():
        if isinstance(value, PlacesRuntime):
            return value
    return None


_S: dict[str, dict[str, str]] = {
    "nl": {
        "nearby_title": "📍 In de buurt",
        "nearby_one": "{name} is vlakbij ({dist} m) — {type}, staat nog op je lijst!",
        "nearby_more": "\nOok dichtbij: {names}",
    },
    "en": {
        "nearby_title": "📍 Nearby",
        "nearby_one": "{name} is close by ({dist} m) — {type}, still on your list!",
        "nearby_more": "\nAlso nearby: {names}",
    },
}


class PlacesRuntime:
    """Per-config-entry runtime; owns the store and side effects."""

    def __init__(
        self, hass: HomeAssistant, entry: ConfigEntry, store: PlacesStore
    ) -> None:
        self.hass = hass
        self.entry = entry
        self.store = store
        self._proximity_unsub = None

    @property
    def options(self) -> dict[str, Any]:
        return get_options(self.entry)

    async def async_changed(self) -> None:
        """Persist and notify listeners (entities, live panel) of a change."""
        await self.store.async_save()
        async_dispatcher_send(self.hass, SIGNAL_UPDATED)

    # ------------------------------------------------------------- geocoding
    def schedule_auto_geocode(self, place_id: str, query: str | None = None) -> None:
        """Geocode a place in the background when it has no pin yet.

        Only runs for places without user-provided coordinates. The query
        defaults to the address; imports may pass their own (name + city).
        """
        place = self.store.places.get(place_id)
        if place is None or place.get("latitude") is not None:
            return
        if place.get("geo_source") is not None:
            return
        query = (query or place.get("address") or "").strip()
        if not query:
            return
        self.entry.async_create_background_task(
            self.hass,
            self._async_auto_geocode(place_id, query),
            f"places_assistant_geocode_{place_id}",
        )

    async def _async_auto_geocode(self, place_id: str, query: str) -> None:
        try:
            results = await async_geocode(self.hass, query, limit=1)
        except GeocodeError as err:
            _LOGGER.warning("Geocoding '%s' failed: %s", query, err)
            return
        # Re-fetch: the place may have been edited or removed meanwhile.
        place = self.store.places.get(place_id)
        if place is None or not results or place.get("latitude") is not None:
            return
        place["latitude"] = results[0]["latitude"]
        place["longitude"] = results[0]["longitude"]
        place["geo_source"] = GEO_AUTO
        await self.async_changed()

    # ------------------------------------------------------------- proximity
    @callback
    def async_setup_proximity(self) -> None:
        """(Re)subscribe to location updates of household members.

        Called at setup and whenever the household mapping changes; the
        subscription follows exactly the members with proximity enabled.
        """
        if self._proximity_unsub is not None:
            self._proximity_unsub()
            self._proximity_unsub = None
        entities = [
            m["person_entity"]
            for m in self.store.household
            if m.get("enabled") and m.get("proximity") and m.get("notify_service")
        ]
        if not entities or not self.options[CONF_PROXIMITY_ENABLED]:
            return
        self._proximity_unsub = async_track_state_change_event(
            self.hass, entities, self._async_person_moved
        )

    @callback
    def async_teardown_proximity(self) -> None:
        if self._proximity_unsub is not None:
            self._proximity_unsub()
            self._proximity_unsub = None

    async def _async_person_moved(self, event: Event) -> None:
        new_state = event.data.get("new_state")
        if new_state is None or new_state.state in ("home", "unknown", "unavailable"):
            # No pings while at home: a wishlist spot around the corner
            # would otherwise fire on every GPS update.
            return
        lat = new_state.attributes.get("latitude")
        lon = new_state.attributes.get("longitude")
        if lat is None or lon is None:
            return
        entity_id = event.data["entity_id"]
        member = next(
            (m for m in self.store.household if m["person_entity"] == entity_id), None
        )
        if member is None or not member.get("notify_service"):
            return

        radius = float(self.options[CONF_PROXIMITY_RADIUS] or DEFAULT_PROXIMITY_RADIUS)
        cooldown = timedelta(
            hours=float(self.options[CONF_PROXIMITY_COOLDOWN] or DEFAULT_PROXIMITY_COOLDOWN)
        )
        now = dt_util.utcnow()
        nearby_meta: dict[str, str] = self.store.meta.setdefault("nearby", {})

        hits: list[tuple[float, dict[str, Any]]] = []
        for place in self.store.places.values():
            if place.get("latitude") is None or place.get("longitude") is None:
                continue
            if entity_id in visited_persons(place):
                continue
            meters = distance(lat, lon, place["latitude"], place["longitude"])
            if meters is None or meters > radius:
                continue
            key = f"{entity_id}|{place['id']}"
            last = _parse_ts(nearby_meta.get(key))
            if last is not None and now - last < cooldown:
                continue
            hits.append((meters, place))
        if not hits:
            return

        hits.sort(key=lambda h: h[0])
        for meters, place in hits:
            nearby_meta[f"{entity_id}|{place['id']}"] = now.isoformat()
        _prune_nearby(nearby_meta, now)
        await self.store.async_save()

        lang = resolve_language(self.hass)
        first_dist, first = hits[0]
        message = localized(
            _S,
            lang,
            "nearby_one",
            name=first["name"],
            dist=int(round(first_dist)),
            type=type_label(first.get("type"), lang).lower(),
        )
        if len(hits) > 1:
            names = ", ".join(p["name"] for _, p in hits[1:4])
            message += localized(_S, lang, "nearby_more", names=names)

        self.hass.bus.async_fire(
            EVENT_NEARBY,
            {
                "person_entity": entity_id,
                "places": [
                    {"id": p["id"], "name": p["name"], "distance_m": int(round(d))}
                    for d, p in hits
                ],
            },
        )

        service = str(member["notify_service"]).removeprefix("notify.")
        try:
            await self.hass.services.async_call(
                "notify",
                service,
                {
                    "title": localized(_S, lang, "nearby_title"),
                    "message": message,
                    # Companion apps open this on tap.
                    "data": {"url": gmaps_link(first), "clickAction": gmaps_link(first)},
                },
                blocking=False,
            )
        except Exception as err:  # noqa: BLE001 — a bad notify service must not crash tracking
            _LOGGER.warning("Nearby push via notify.%s failed: %s", service, err)


def _parse_ts(value: Any):
    if not value:
        return None
    try:
        return dt_util.parse_datetime(value)
    except (TypeError, ValueError):
        return None


def _prune_nearby(nearby: dict[str, str], now) -> None:
    stale = [
        key
        for key, value in nearby.items()
        if (ts := _parse_ts(value)) is None or now - ts > _NEARBY_PRUNE
    ]
    for key in stale:
        nearby.pop(key, None)
