"""Service handlers for Places Assistant (automation/voice-friendly API)."""

from __future__ import annotations

import logging
import random
from typing import Any

import voluptuous as vol

from homeassistant.core import HomeAssistant, ServiceCall, SupportsResponse
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers import config_validation as cv

from .const import (
    DOMAIN,
    EVENT_PLACE_ADDED,
    EVENT_PLACE_REMOVED,
    EVENT_VISITED,
    MAX_PRICE,
    MAX_RATING,
    PLACE_TYPES,
    gmaps_link,
    shared_text,
)
from .coordinator import get_runtime
from .store import normalize_tags, rating_average, visited_persons

_LOGGER = logging.getLogger(__name__)

SERVICE_ADD_PLACE = "add_place"
SERVICE_UPDATE_PLACE = "update_place"
SERVICE_REMOVE_PLACE = "remove_place"
SERVICE_MARK_VISITED = "mark_visited"
SERVICE_PICK_RANDOM = "pick_random"

_PLACE_FIELDS = {
    vol.Optional("place_type"): vol.In(list(PLACE_TYPES)),
    vol.Optional("tags"): vol.Any([cv.string], cv.string),
    vol.Optional("lists"): vol.Any([cv.string], cv.string),
    vol.Optional("address"): cv.string,
    vol.Optional("latitude"): vol.Coerce(float),
    vol.Optional("longitude"): vol.Coerce(float),
    vol.Optional("gmaps_url"): cv.string,
    vol.Optional("website"): cv.string,
    vol.Optional("phone"): cv.string,
    vol.Optional("photo"): cv.string,
    vol.Optional("notes"): cv.string,
    vol.Optional("price"): vol.All(vol.Coerce(int), vol.Range(min=0, max=MAX_PRICE)),
    vol.Optional("favorite"): cv.boolean,
    vol.Optional("show_on_map"): cv.boolean,
}

ADD_PLACE_SCHEMA = vol.Schema({vol.Required("name"): cv.string, **_PLACE_FIELDS})
UPDATE_PLACE_SCHEMA = vol.Schema(
    {
        vol.Required("place_id"): cv.string,
        vol.Optional("name"): cv.string,
        **_PLACE_FIELDS,
    }
)
REMOVE_PLACE_SCHEMA = vol.Schema({vol.Required("place_id"): cv.string})
MARK_VISITED_SCHEMA = vol.Schema(
    {
        vol.Required("place_id"): cv.string,
        vol.Optional("persons"): vol.Any([cv.string], cv.string),
        vol.Optional("date"): cv.string,
        vol.Optional("rating"): vol.All(
            vol.Coerce(int), vol.Range(min=1, max=MAX_RATING)
        ),
        vol.Optional("note"): cv.string,
    }
)
PICK_RANDOM_SCHEMA = vol.Schema(
    {
        vol.Optional("place_type"): vol.In(list(PLACE_TYPES)),
        vol.Optional("tags"): vol.Any([cv.string], cv.string),
        vol.Optional("list_name"): cv.string,
        vol.Optional("only_unvisited"): cv.boolean,
        vol.Optional("unvisited_by"): cv.string,
    }
)


def _runtime_or_raise(hass: HomeAssistant):
    runtime = get_runtime(hass)
    if runtime is None:
        raise HomeAssistantError(shared_text(hass, "not_configured"))
    return runtime


async def _caller(hass: HomeAssistant, call: ServiceCall) -> tuple[str | None, str | None]:
    user_id = call.context.user_id
    if not user_id:
        return None, "Supervisor"
    user = await hass.auth.async_get_user(user_id)
    return user_id, user.name if user else None


def _resolve_list_ids(runtime, value: Any) -> list[str]:
    """Service input may name lists by id or by (case-insensitive) name."""
    if isinstance(value, str):
        value = [value]
    if not isinstance(value, (list, tuple)):
        return []
    by_name = {lst["name"].strip().lower(): lst["id"] for lst in runtime.store.lists.values()}
    ids: list[str] = []
    for raw in value:
        raw = str(raw or "").strip()
        if not raw:
            continue
        if raw in runtime.store.lists:
            ids.append(raw)
        elif raw.lower() in by_name:
            ids.append(by_name[raw.lower()])
    return ids


def _as_changes(runtime, data: dict[str, Any]) -> dict[str, Any]:
    changes = {k: v for k, v in data.items() if k not in ("place_id", "place_type", "lists")}
    if "place_type" in data:
        changes["type"] = data["place_type"]
    if "lists" in data:
        changes["lists"] = _resolve_list_ids(runtime, data["lists"])
    return changes


def async_setup_services(hass: HomeAssistant) -> None:
    if hass.services.has_service(DOMAIN, SERVICE_ADD_PLACE):
        return

    async def add_place(call: ServiceCall) -> dict[str, Any]:
        runtime = _runtime_or_raise(hass)
        data = _as_changes(runtime, dict(call.data))
        data["added_by"], data["added_by_name"] = await _caller(hass, call)
        place = runtime.store.build_place(data)
        if not place["name"]:
            raise HomeAssistantError(shared_text(hass, "name_required"))
        runtime.store.add_place(place)
        await runtime.async_changed()
        runtime.schedule_auto_geocode(place["id"])
        hass.bus.async_fire(
            EVENT_PLACE_ADDED, {"id": place["id"], "name": place["name"]}
        )
        return {"place": place}

    async def update_place(call: ServiceCall) -> dict[str, Any]:
        runtime = _runtime_or_raise(hass)
        place_id = call.data["place_id"]
        place = runtime.store.update_place(place_id, _as_changes(runtime, dict(call.data)))
        if place is None:
            raise HomeAssistantError(shared_text(hass, "place_not_found", id=place_id))
        await runtime.async_changed()
        runtime.schedule_auto_geocode(place_id)
        return {"place": place}

    async def remove_place(call: ServiceCall) -> None:
        runtime = _runtime_or_raise(hass)
        place = runtime.store.remove_place(call.data["place_id"])
        if place is None:
            raise HomeAssistantError(
                shared_text(hass, "place_not_found", id=call.data["place_id"])
            )
        await runtime.async_changed()
        hass.bus.async_fire(
            EVENT_PLACE_REMOVED, {"id": place["id"], "name": place["name"]}
        )

    async def mark_visited(call: ServiceCall) -> dict[str, Any]:
        runtime = _runtime_or_raise(hass)
        place_id = call.data["place_id"]
        persons = call.data.get("persons") or []
        if isinstance(persons, str):
            persons = [persons]
        if not persons:
            # No explicit persons: mark for every household member.
            persons = [m["person_entity"] for m in runtime.store.household]
        by, by_name = await _caller(hass, call)
        rating = call.data.get("rating")
        visits = runtime.store.add_visits(
            place_id,
            list(persons),
            visit_date=call.data.get("date"),
            ratings={p: rating for p in persons} if rating else None,
            note=call.data.get("note") or "",
            by=by,
            by_name=by_name,
        )
        if visits is None:
            raise HomeAssistantError(shared_text(hass, "place_not_found", id=place_id))
        await runtime.async_changed()
        place = runtime.store.places[place_id]
        hass.bus.async_fire(
            EVENT_VISITED,
            {
                "id": place["id"],
                "name": place["name"],
                "persons": [v["person"] for v in visits],
            },
        )
        return {"place": place}

    async def pick_random(call: ServiceCall) -> dict[str, Any]:
        """Pick one place matching the filters — 'where shall we eat?'."""
        runtime = _runtime_or_raise(hass)
        tags = set(normalize_tags(call.data.get("tags")))
        list_ids = set(_resolve_list_ids(runtime, call.data.get("list_name")))
        candidates = []
        for place in runtime.store.places.values():
            if call.data.get("place_type") and place.get("type") != call.data["place_type"]:
                continue
            if tags and not tags.issubset(set(place.get("tags") or [])):
                continue
            if list_ids and not list_ids & set(place.get("lists") or []):
                continue
            visited = visited_persons(place)
            if call.data.get("only_unvisited") and visited:
                continue
            unvisited_by = str(call.data.get("unvisited_by") or "").strip()
            if unvisited_by and unvisited_by in visited:
                continue
            candidates.append(place)
        if not candidates:
            raise HomeAssistantError(shared_text(hass, "no_match"))
        place = random.choice(candidates)
        return {
            "place": place,
            "gmaps": gmaps_link(place),
            "rating_avg": rating_average(place),
            "candidates": len(candidates),
        }

    hass.services.async_register(
        DOMAIN,
        SERVICE_ADD_PLACE,
        add_place,
        schema=ADD_PLACE_SCHEMA,
        supports_response=SupportsResponse.OPTIONAL,
    )
    hass.services.async_register(
        DOMAIN,
        SERVICE_UPDATE_PLACE,
        update_place,
        schema=UPDATE_PLACE_SCHEMA,
        supports_response=SupportsResponse.OPTIONAL,
    )
    hass.services.async_register(
        DOMAIN, SERVICE_REMOVE_PLACE, remove_place, schema=REMOVE_PLACE_SCHEMA
    )
    hass.services.async_register(
        DOMAIN,
        SERVICE_MARK_VISITED,
        mark_visited,
        schema=MARK_VISITED_SCHEMA,
        supports_response=SupportsResponse.OPTIONAL,
    )
    hass.services.async_register(
        DOMAIN,
        SERVICE_PICK_RANDOM,
        pick_random,
        schema=PICK_RANDOM_SCHEMA,
        supports_response=SupportsResponse.ONLY,
    )


def async_unload_services(hass: HomeAssistant) -> None:
    for service in (
        SERVICE_ADD_PLACE,
        SERVICE_UPDATE_PLACE,
        SERVICE_REMOVE_PLACE,
        SERVICE_MARK_VISITED,
        SERVICE_PICK_RANDOM,
    ):
        hass.services.async_remove(DOMAIN, service)
