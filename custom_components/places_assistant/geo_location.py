"""Geo-location entities: every saved place appears on the native Home
Assistant map.

Each list is its own source (``places_<slug>``), so a map card can show
exactly the "layers" it wants::

    type: map
    geo_location_sources:
      - places_rome_2026
      - places_restaurants

Places that are in no list use the catch-all source ``places_assistant``.
Toggling a list's "show on map" switch (or a place's own toggle) adds and
removes these entities live.
"""

from __future__ import annotations

import logging
from typing import Any

from homeassistant.components.geo_location import GeolocationEvent
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import UnitOfLength
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.dispatcher import async_dispatcher_connect
from homeassistant.helpers.entity_platform import AddEntitiesCallback
from homeassistant.util.location import distance

from .const import DOMAIN, PLACE_TYPES, SIGNAL_UPDATED, gmaps_link
from .coordinator import PlacesRuntime
from .store import rating_average, visited_persons

_LOGGER = logging.getLogger(__name__)

_NO_LIST = "__none__"


def _memberships(place: dict[str, Any]) -> list[str]:
    return list(place.get("lists") or []) or [_NO_LIST]


def _eligible(runtime: PlacesRuntime, place: dict[str, Any] | None, list_id: str) -> bool:
    if not (
        place
        and place.get("show_on_map", True)
        and place.get("latitude") is not None
        and place.get("longitude") is not None
    ):
        return False
    if list_id not in _memberships(place):
        return False
    if list_id == _NO_LIST:
        return True
    lst = runtime.store.lists.get(list_id)
    return bool(lst and lst.get("show_on_map", True))


async def async_setup_entry(
    hass: HomeAssistant,
    entry: ConfigEntry,
    async_add_entities: AddEntitiesCallback,
) -> None:
    runtime: PlacesRuntime = hass.data[DOMAIN][entry.entry_id]
    tracked: set[tuple[str, str]] = set()

    @callback
    def _sync() -> None:
        """Add map pins for (place, list) pairs that just became eligible.

        Removal is handled by each entity itself (it watches the same
        signal); ``tracked`` prevents duplicate adds while an entity is
        being torn down in the same tick.
        """
        new = []
        for place_id, place in runtime.store.places.items():
            for list_id in _memberships(place):
                key = (place_id, list_id)
                if key in tracked or not _eligible(runtime, place, list_id):
                    continue
                tracked.add(key)
                new.append(PlaceLocation(runtime, place_id, list_id, tracked))
        if new:
            async_add_entities(new)

    entry.async_on_unload(async_dispatcher_connect(hass, SIGNAL_UPDATED, _sync))
    _sync()


class PlaceLocation(GeolocationEvent):
    """A saved place on the map. State = distance from home (km)."""

    _attr_should_poll = False
    _attr_unit_of_measurement = UnitOfLength.KILOMETERS

    def __init__(
        self,
        runtime: PlacesRuntime,
        place_id: str,
        list_id: str,
        tracked: set[tuple[str, str]],
    ) -> None:
        self._runtime = runtime
        self._place_id = place_id
        self._list_id = list_id
        self._tracked = tracked
        self._attr_unique_id = f"{runtime.entry.entry_id}_{place_id}_{list_id}"

    @property
    def _place(self) -> dict | None:
        return self._runtime.store.places.get(self._place_id)

    @property
    def _list(self) -> dict | None:
        if self._list_id == _NO_LIST:
            return None
        return self._runtime.store.lists.get(self._list_id)

    @property
    def source(self) -> str:
        lst = self._list
        return f"places_{lst['slug']}" if lst else DOMAIN

    async def async_added_to_hass(self) -> None:
        self.async_on_remove(
            async_dispatcher_connect(self.hass, SIGNAL_UPDATED, self._handle_update)
        )

    @callback
    def _handle_update(self) -> None:
        if not _eligible(self._runtime, self._place, self._list_id):
            self._tracked.discard((self._place_id, self._list_id))
            self.hass.async_create_task(self._async_remove_self())
            return
        self.async_write_ha_state()

    async def _async_remove_self(self) -> None:
        """Remove the entity and its registry entry (place gone/hidden)."""
        await self.async_remove(force_remove=True)
        registry = er.async_get(self.hass)
        entity_id = registry.async_get_entity_id(
            "geo_location", DOMAIN, self._attr_unique_id
        )
        if entity_id:
            registry.async_remove(entity_id)

    @property
    def name(self) -> str | None:
        place = self._place
        return place["name"] if place else None

    @property
    def latitude(self) -> float | None:
        place = self._place
        return place.get("latitude") if place else None

    @property
    def longitude(self) -> float | None:
        place = self._place
        return place.get("longitude") if place else None

    @property
    def distance(self) -> float | None:
        """Kilometres between this place and the Home Assistant home zone."""
        place = self._place
        if not place or place.get("latitude") is None:
            return None
        meters = distance(
            self.hass.config.latitude,
            self.hass.config.longitude,
            place["latitude"],
            place["longitude"],
        )
        return round(meters / 1000, 2) if meters is not None else None

    @property
    def entity_picture(self) -> str | None:
        place = self._place
        return (place.get("photo") or None) if place else None

    @property
    def icon(self) -> str | None:
        place = self._place
        if not place:
            return "mdi:map-marker"
        return PLACE_TYPES.get(place.get("type"), {}).get("icon", "mdi:map-marker")

    @property
    def extra_state_attributes(self) -> dict:
        place = self._place
        if not place:
            return {}
        lst = self._list
        list_names = [
            self._runtime.store.lists[list_id]["name"]
            for list_id in place.get("lists") or []
            if list_id in self._runtime.store.lists
        ]
        return {
            "place_id": place["id"],
            "type": place.get("type"),
            "tags": place.get("tags") or [],
            "list": lst["name"] if lst else None,
            "lists": list_names,
            "visited_by": visited_persons(place),
            "rating": rating_average(place),
            "favorite": bool(place.get("favorite")),
            "price": place.get("price") or 0,
            "address": place.get("address") or "",
            "google_maps": gmaps_link(place),
        }
