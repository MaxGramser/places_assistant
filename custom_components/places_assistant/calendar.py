"""Trip calendar for Places Assistant: every list with travel dates shows
up as an all-day event block."""

from __future__ import annotations

from datetime import datetime, timedelta

from homeassistant.components.calendar import CalendarEntity, CalendarEvent
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.device_registry import DeviceInfo
from homeassistant.helpers.dispatcher import async_dispatcher_connect
from homeassistant.helpers.entity_platform import AddEntitiesCallback
from homeassistant.util import dt as dt_util

from .const import DOMAIN, SIGNAL_UPDATED
from .coordinator import PlacesRuntime
from .store import parse_date


async def async_setup_entry(
    hass: HomeAssistant,
    entry: ConfigEntry,
    async_add_entities: AddEntitiesCallback,
) -> None:
    runtime: PlacesRuntime = hass.data[DOMAIN][entry.entry_id]
    async_add_entities([TripsCalendar(runtime)])


def _event_for(lst: dict, start, end) -> CalendarEvent:
    return CalendarEvent(
        start=start,
        end=end + timedelta(days=1),  # all-day events end the day after
        summary=f"✈️ {lst['name']}",
        description=None,
    )


class TripsCalendar(CalendarEntity):
    """All-day events for every list that has trip dates."""

    _attr_has_entity_name = True
    _attr_translation_key = "trips"
    _attr_icon = "mdi:airplane-takeoff"

    def __init__(self, runtime: PlacesRuntime) -> None:
        self._runtime = runtime
        self._attr_unique_id = f"{runtime.entry.entry_id}_trips"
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

    def _trips(self) -> list[tuple]:
        rows = []
        for lst in self._runtime.store.lists.values():
            trip = lst.get("trip") or {}
            start, end = parse_date(trip.get("start")), parse_date(trip.get("end"))
            if start is None or end is None:
                continue
            rows.append((start, end, lst))
        rows.sort(key=lambda r: (r[0], r[2]["name"].lower()))
        return rows

    @property
    def event(self) -> CalendarEvent | None:
        """The active trip, else the next upcoming one."""
        today = dt_util.now().date()
        for start, end, lst in self._trips():
            if end >= today:
                return _event_for(lst, start, end)
        return None

    async def async_get_events(
        self, hass: HomeAssistant, start_date: datetime, end_date: datetime
    ) -> list[CalendarEvent]:
        window_start = dt_util.as_local(start_date).date()
        window_end = dt_util.as_local(end_date).date()
        return [
            _event_for(lst, start, end)
            for start, end, lst in self._trips()
            if start < window_end and end >= window_start
        ]
