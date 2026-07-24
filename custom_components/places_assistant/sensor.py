"""Sensors for Places Assistant."""

from __future__ import annotations

from homeassistant.components.sensor import SensorEntity
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.device_registry import DeviceInfo
from homeassistant.helpers.dispatcher import async_dispatcher_connect
from homeassistant.helpers.entity_platform import AddEntitiesCallback
from homeassistant.util import dt as dt_util

from .const import DOMAIN, PLACE_TYPES, SIGNAL_UPDATED
from .coordinator import PlacesRuntime
from .store import visited_persons


async def async_setup_entry(
    hass: HomeAssistant,
    entry: ConfigEntry,
    async_add_entities: AddEntitiesCallback,
) -> None:
    runtime: PlacesRuntime = hass.data[DOMAIN][entry.entry_id]
    async_add_entities(
        [PlacesTotalSensor(runtime), PlacesTodoSensor(runtime), NextTripSensor(runtime)]
    )


class _PlacesSensorBase(SensorEntity):
    _attr_has_entity_name = True
    _attr_should_poll = False

    def __init__(self, runtime: PlacesRuntime, key: str) -> None:
        self._runtime = runtime
        self._attr_unique_id = f"{runtime.entry.entry_id}_{key}"
        self._attr_device_info = DeviceInfo(
            identifiers={(DOMAIN, runtime.entry.entry_id)},
            name="Places Assistant",
            manufacturer="Places Assistant",
        )

    async def async_added_to_hass(self) -> None:
        self.async_on_remove(
            async_dispatcher_connect(self.hass, SIGNAL_UPDATED, self._handle_update)
        )

    @callback
    def _handle_update(self) -> None:
        self.async_write_ha_state()


class PlacesTotalSensor(_PlacesSensorBase):
    _attr_translation_key = "places_total"
    _attr_icon = "mdi:map-marker-multiple"
    _attr_native_unit_of_measurement = "places"

    def __init__(self, runtime: PlacesRuntime) -> None:
        super().__init__(runtime, "places_total")

    @property
    def native_value(self) -> int:
        return len(self._runtime.store.places)

    @property
    def extra_state_attributes(self) -> dict:
        places = list(self._runtime.store.places.values())
        return {
            "by_type": {
                t: sum(1 for p in places if p.get("type") == t) for t in PLACE_TYPES
            },
            "by_list": {
                lst["name"]: sum(
                    1 for p in places if lst["id"] in (p.get("lists") or [])
                )
                for lst in self._runtime.store.lists.values()
            },
            "favorites": sum(1 for p in places if p.get("favorite")),
            "on_map": sum(
                1
                for p in places
                if p.get("show_on_map") and p.get("latitude") is not None
            ),
            "tags": len(self._runtime.store.all_tags()),
        }


class PlacesTodoSensor(_PlacesSensorBase):
    """How many places nobody has visited yet — the family wishlist size."""

    _attr_translation_key = "places_todo"
    _attr_icon = "mdi:map-marker-star-outline"
    _attr_native_unit_of_measurement = "places"

    def __init__(self, runtime: PlacesRuntime) -> None:
        super().__init__(runtime, "places_todo")

    @property
    def native_value(self) -> int:
        return len(self._runtime.store.todo_places())

    @property
    def extra_state_attributes(self) -> dict:
        todo = self._runtime.store.todo_places()
        return {
            "by_type": {
                t: sum(1 for p in todo if p.get("type") == t) for t in PLACE_TYPES
            },
            "favorites": sum(1 for p in todo if p.get("favorite")),
        }


class NextTripSensor(_PlacesSensorBase):
    """The active or next upcoming trip; details in the attributes."""

    _attr_translation_key = "next_trip"
    _attr_icon = "mdi:airplane-takeoff"

    def __init__(self, runtime: PlacesRuntime) -> None:
        super().__init__(runtime, "next_trip")

    def _trip(self) -> dict | None:
        return self._runtime.store.next_trip(dt_util.now().date())

    @property
    def native_value(self) -> str | None:
        trip = self._trip()
        return trip["name"] if trip else None

    @property
    def extra_state_attributes(self) -> dict:
        trip = self._trip()
        if not trip:
            return {"active": False}
        state = trip["trip_state"]
        places = [
            p["name"]
            for p in self._runtime.store.places.values()
            if trip["id"] in (p.get("lists") or [])
        ]
        todo = [
            p["name"]
            for p in self._runtime.store.places.values()
            if trip["id"] in (p.get("lists") or []) and not visited_persons(p)
        ]
        return {
            "list_id": trip["id"],
            "start": state["start"],
            "end": state["end"],
            "days_until": state["days_until"],
            "active": state["active"],
            "places": len(places),
            "todo": len(todo),
        }
