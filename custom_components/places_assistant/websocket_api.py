"""WebSocket API powering the Places Assistant panel."""

from __future__ import annotations

import logging
from typing import Any

import voluptuous as vol

from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.dispatcher import async_dispatcher_connect
from homeassistant.util import dt as dt_util

from .const import (
    CONF_FALLBACK_NOTIFY,
    CONF_PROXIMITY_ENABLED,
    CONF_PROXIMITY_RADIUS,
    DOMAIN,
    EVENT_PLACE_ADDED,
    EVENT_PLACE_REMOVED,
    EVENT_VISITED,
    PLACE_TYPES,
    SIGNAL_UPDATED,
    gmaps_link,
    shared_text,
)
from .coordinator import PlacesRuntime, get_runtime
from .geocode import GeocodeError, async_geocode
from .gmaps import GmapsError, async_resolve_gmaps, parse_takeout
from .store import rating_average, trip_state, visited_persons

_LOGGER = logging.getLogger(__name__)


def async_register_websocket(hass: HomeAssistant) -> None:
    websocket_api.async_register_command(hass, ws_subscribe)
    websocket_api.async_register_command(hass, ws_get_state)
    websocket_api.async_register_command(hass, ws_add_place)
    websocket_api.async_register_command(hass, ws_update_place)
    websocket_api.async_register_command(hass, ws_remove_place)
    websocket_api.async_register_command(hass, ws_bulk_update)
    websocket_api.async_register_command(hass, ws_bulk_remove)
    websocket_api.async_register_command(hass, ws_add_visit)
    websocket_api.async_register_command(hass, ws_remove_visit)
    websocket_api.async_register_command(hass, ws_add_list)
    websocket_api.async_register_command(hass, ws_update_list)
    websocket_api.async_register_command(hass, ws_remove_list)
    websocket_api.async_register_command(hass, ws_geocode)
    websocket_api.async_register_command(hass, ws_parse_gmaps)
    websocket_api.async_register_command(hass, ws_parse_takeout)
    websocket_api.async_register_command(hass, ws_import_places)
    websocket_api.async_register_command(hass, ws_set_household)


def _enrich_place(place: dict[str, Any]) -> dict[str, Any]:
    return {
        **place,
        "visited_by": visited_persons(place),
        "rating_avg": rating_average(place),
        "gmaps": gmaps_link(place),
    }


def _serialize_state(hass: HomeAssistant, runtime: PlacesRuntime) -> dict[str, Any]:
    opts = runtime.options
    today = dt_util.now().date()
    places = [_enrich_place(p) for p in runtime.store.places.values()]
    places.sort(key=lambda p: p["name"].lower())
    counts: dict[str, int] = {}
    for place in runtime.store.places.values():
        for list_id in place.get("lists") or []:
            counts[list_id] = counts.get(list_id, 0) + 1
    lists = [
        {
            **lst,
            "count": counts.get(lst["id"], 0),
            "trip_state": trip_state(lst.get("trip"), today),
            "source": f"places_{lst['slug']}",
        }
        for lst in runtime.store.lists.values()
    ]
    lists.sort(key=lambda l: l["name"].lower())
    return {
        "places": places,
        "lists": lists,
        "types": PLACE_TYPES,
        "tags": runtime.store.all_tags(),
        "household": runtime.store.household,
        "today": today.isoformat(),
        "home": {
            "latitude": hass.config.latitude,
            "longitude": hass.config.longitude,
        },
        "options": {
            "proximity_enabled": bool(opts.get(CONF_PROXIMITY_ENABLED)),
            "proximity_radius": int(opts.get(CONF_PROXIMITY_RADIUS) or 0),
            "has_fallback_notify": bool((opts.get(CONF_FALLBACK_NOTIFY) or "").strip()),
        },
    }


@callback
def _runtime_or_error(hass, connection, msg) -> PlacesRuntime | None:
    runtime = get_runtime(hass)
    if runtime is None:
        connection.send_error(msg["id"], "not_ready", shared_text(hass, "not_loaded"))
        return None
    return runtime


def _caller(connection) -> tuple[str | None, str | None]:
    user = getattr(connection, "user", None)
    if user is None:
        return None, None
    return user.id, user.name


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/subscribe"})
@websocket_api.async_response
async def ws_subscribe(hass, connection, msg) -> None:
    runtime = _runtime_or_error(hass, connection, msg)
    if runtime is None:
        return

    @callback
    def _forward() -> None:
        connection.send_message(
            websocket_api.event_message(msg["id"], _serialize_state(hass, runtime))
        )

    connection.subscriptions[msg["id"]] = async_dispatcher_connect(
        hass, SIGNAL_UPDATED, _forward
    )
    connection.send_result(msg["id"])
    _forward()


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/get_state"})
@websocket_api.async_response
async def ws_get_state(hass, connection, msg) -> None:
    runtime = _runtime_or_error(hass, connection, msg)
    if runtime is None:
        return
    connection.send_result(msg["id"], _serialize_state(hass, runtime))


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/add_place",
        vol.Required("place"): dict,
    }
)
@websocket_api.async_response
async def ws_add_place(hass, connection, msg) -> None:
    runtime = _runtime_or_error(hass, connection, msg)
    if runtime is None:
        return
    data = dict(msg["place"])
    data["added_by"], data["added_by_name"] = _caller(connection)
    place = runtime.store.build_place(data)
    if not place["name"]:
        connection.send_error(msg["id"], "invalid", shared_text(hass, "name_required"))
        return
    runtime.store.add_place(place)
    await runtime.async_changed()
    runtime.schedule_auto_geocode(place["id"])
    hass.bus.async_fire(EVENT_PLACE_ADDED, {"id": place["id"], "name": place["name"]})
    connection.send_result(msg["id"], {"place": _enrich_place(place)})


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/update_place",
        vol.Required("place_id"): str,
        vol.Required("changes"): dict,
    }
)
@websocket_api.async_response
async def ws_update_place(hass, connection, msg) -> None:
    runtime = _runtime_or_error(hass, connection, msg)
    if runtime is None:
        return
    place = runtime.store.update_place(msg["place_id"], dict(msg["changes"]))
    if place is None:
        connection.send_error(
            msg["id"], "not_found", shared_text(hass, "place_not_found", id=msg["place_id"])
        )
        return
    await runtime.async_changed()
    runtime.schedule_auto_geocode(place["id"])
    connection.send_result(msg["id"], {"place": _enrich_place(place)})


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/remove_place",
        vol.Required("place_id"): str,
    }
)
@websocket_api.async_response
async def ws_remove_place(hass, connection, msg) -> None:
    runtime = _runtime_or_error(hass, connection, msg)
    if runtime is None:
        return
    place = runtime.store.remove_place(msg["place_id"])
    if place is None:
        connection.send_error(
            msg["id"], "not_found", shared_text(hass, "place_not_found", id=msg["place_id"])
        )
        return
    await runtime.async_changed()
    hass.bus.async_fire(EVENT_PLACE_REMOVED, {"id": place["id"], "name": place["name"]})
    connection.send_result(msg["id"], {"place": place})


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/bulk_update",
        vol.Required("place_ids"): [str],
        vol.Required("changes"): dict,
    }
)
@websocket_api.async_response
async def ws_bulk_update(hass, connection, msg) -> None:
    """Apply the same changes to a selection of places."""
    runtime = _runtime_or_error(hass, connection, msg)
    if runtime is None:
        return
    count = 0
    for place_id in msg["place_ids"]:
        if runtime.store.update_place(place_id, dict(msg["changes"])) is not None:
            count += 1
    if count:
        await runtime.async_changed()
    connection.send_result(msg["id"], {"count": count})


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/bulk_remove",
        vol.Required("place_ids"): [str],
    }
)
@websocket_api.async_response
async def ws_bulk_remove(hass, connection, msg) -> None:
    runtime = _runtime_or_error(hass, connection, msg)
    if runtime is None:
        return
    count = 0
    for place_id in msg["place_ids"]:
        place = runtime.store.remove_place(place_id)
        if place is not None:
            count += 1
            hass.bus.async_fire(
                EVENT_PLACE_REMOVED, {"id": place["id"], "name": place["name"]}
            )
    if count:
        await runtime.async_changed()
    connection.send_result(msg["id"], {"count": count})


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/add_visit",
        vol.Required("place_id"): str,
        vol.Required("persons"): [str],
        vol.Optional("date"): vol.Any(str, None),
        vol.Optional("ratings"): dict,
        vol.Optional("note"): str,
    }
)
@websocket_api.async_response
async def ws_add_visit(hass, connection, msg) -> None:
    """Check off a place for one or more household members."""
    runtime = _runtime_or_error(hass, connection, msg)
    if runtime is None:
        return
    by, by_name = _caller(connection)
    visits = runtime.store.add_visits(
        msg["place_id"],
        list(msg["persons"]),
        visit_date=msg.get("date"),
        ratings=dict(msg.get("ratings") or {}),
        note=msg.get("note") or "",
        by=by,
        by_name=by_name,
    )
    if visits is None:
        connection.send_error(
            msg["id"], "not_found", shared_text(hass, "place_not_found", id=msg["place_id"])
        )
        return
    await runtime.async_changed()
    place = runtime.store.places[msg["place_id"]]
    hass.bus.async_fire(
        EVENT_VISITED,
        {
            "id": place["id"],
            "name": place["name"],
            "persons": [v["person"] for v in visits],
        },
    )
    connection.send_result(msg["id"], {"place": _enrich_place(place)})


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/remove_visit",
        vol.Required("place_id"): str,
        vol.Required("visit_id"): str,
    }
)
@websocket_api.async_response
async def ws_remove_visit(hass, connection, msg) -> None:
    runtime = _runtime_or_error(hass, connection, msg)
    if runtime is None:
        return
    visit = runtime.store.remove_visit(msg["place_id"], msg["visit_id"])
    if visit is None:
        connection.send_error(
            msg["id"], "not_found", shared_text(hass, "visit_not_found", id=msg["visit_id"])
        )
        return
    await runtime.async_changed()
    connection.send_result(msg["id"], {"visit": visit})


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/add_list",
        vol.Required("list"): dict,
    }
)
@websocket_api.async_response
async def ws_add_list(hass, connection, msg) -> None:
    runtime = _runtime_or_error(hass, connection, msg)
    if runtime is None:
        return
    lst = runtime.store.build_list(dict(msg["list"]))
    if not lst["name"]:
        connection.send_error(msg["id"], "invalid", shared_text(hass, "name_required"))
        return
    runtime.store.add_list(lst)
    await runtime.async_changed()
    connection.send_result(msg["id"], {"list": lst})


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/update_list",
        vol.Required("list_id"): str,
        vol.Required("changes"): dict,
    }
)
@websocket_api.async_response
async def ws_update_list(hass, connection, msg) -> None:
    runtime = _runtime_or_error(hass, connection, msg)
    if runtime is None:
        return
    lst = runtime.store.update_list(msg["list_id"], dict(msg["changes"]))
    if lst is None:
        connection.send_error(
            msg["id"], "not_found", shared_text(hass, "list_not_found", id=msg["list_id"])
        )
        return
    await runtime.async_changed()
    connection.send_result(msg["id"], {"list": lst})


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/remove_list",
        vol.Required("list_id"): str,
    }
)
@websocket_api.async_response
async def ws_remove_list(hass, connection, msg) -> None:
    """Remove a list; places stay and simply lose the membership."""
    runtime = _runtime_or_error(hass, connection, msg)
    if runtime is None:
        return
    lst = runtime.store.remove_list(msg["list_id"])
    if lst is None:
        connection.send_error(
            msg["id"], "not_found", shared_text(hass, "list_not_found", id=msg["list_id"])
        )
        return
    await runtime.async_changed()
    connection.send_result(msg["id"], {"list": lst})


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/geocode",
        vol.Required("query"): str,
    }
)
@websocket_api.async_response
async def ws_geocode(hass, connection, msg) -> None:
    """Look up location candidates so the panel can offer a pick-list."""
    runtime = _runtime_or_error(hass, connection, msg)
    if runtime is None:
        return
    try:
        results = await async_geocode(hass, msg["query"])
    except GeocodeError as err:
        connection.send_error(
            msg["id"], "geocode_failed", shared_text(hass, "geocode_failed", reason=err)
        )
        return
    connection.send_result(msg["id"], {"results": results})


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/parse_gmaps",
        vol.Required("url"): str,
    }
)
@websocket_api.async_response
async def ws_parse_gmaps(hass, connection, msg) -> None:
    """Turn a pasted Google Maps link into a prefilled place candidate."""
    runtime = _runtime_or_error(hass, connection, msg)
    if runtime is None:
        return
    try:
        result = await async_resolve_gmaps(hass, msg["url"])
    except GmapsError as err:
        connection.send_error(
            msg["id"], "gmaps_failed", shared_text(hass, "gmaps_failed", reason=err)
        )
        return
    # A search-style link has a name but no pin yet: geocode it right away
    # so the preview can show a map position.
    if result.get("latitude") is None and result.get("query"):
        try:
            candidates = await async_geocode(hass, result["query"], limit=1)
        except GeocodeError:
            candidates = []
        if candidates:
            result["latitude"] = candidates[0]["latitude"]
            result["longitude"] = candidates[0]["longitude"]
    connection.send_result(msg["id"], result)


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/parse_takeout",
        vol.Required("text"): str,
    }
)
@websocket_api.async_response
async def ws_parse_takeout(hass, connection, msg) -> None:
    """Parse a Takeout file into import candidates (nothing is stored yet)."""
    runtime = _runtime_or_error(hass, connection, msg)
    if runtime is None:
        return
    existing = {p["name"].strip().lower() for p in runtime.store.places.values()}
    candidates = parse_takeout(msg["text"])
    for cand in candidates:
        cand["exists"] = cand["name"].strip().lower() in existing
    connection.send_result(msg["id"], {"places": candidates})


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/import_places",
        vol.Required("places"): [dict],
        vol.Optional("list_ids"): [str],
        vol.Optional("place_type"): str,
    }
)
@websocket_api.async_response
async def ws_import_places(hass, connection, msg) -> None:
    """Bulk-add previously parsed candidates (from the import preview)."""
    runtime = _runtime_or_error(hass, connection, msg)
    if runtime is None:
        return
    by, by_name = _caller(connection)
    list_ids = list(msg.get("list_ids") or [])
    geocode_later: list[tuple[str, str]] = []
    added = 0
    for data in msg["places"]:
        data = dict(data)
        query = str(data.pop("query", "") or "")
        data.pop("exists", None)
        data.setdefault("lists", list_ids)
        if msg.get("place_type") and not data.get("type"):
            data["type"] = msg["place_type"]
        if data.get("latitude") is not None:
            data.setdefault("geo_source", "gmaps" if data.get("gmaps_url") else "manual")
        data["added_by"], data["added_by_name"] = by, by_name
        place = runtime.store.build_place(data)
        if not place["name"]:
            continue
        runtime.store.add_place(place)
        added += 1
        if place["latitude"] is None and query:
            geocode_later.append((place["id"], query))
    if added:
        await runtime.async_changed()
        # Nominatim allows 1 req/s; the geocoder's lock serialises these.
        for place_id, query in geocode_later:
            runtime.schedule_auto_geocode(place_id, query)
    connection.send_result(
        msg["id"], {"count": added, "geocoding": len(geocode_later)}
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/set_household",
        vol.Required("household"): list,
    }
)
@websocket_api.async_response
async def ws_set_household(hass, connection, msg) -> None:
    """Store who lives here, their push service and proximity opt-in."""
    runtime = _runtime_or_error(hass, connection, msg)
    if runtime is None:
        return
    runtime.store.set_household(list(msg["household"]))
    runtime.async_setup_proximity()
    await runtime.async_changed()
    connection.send_result(msg["id"], {"household": runtime.store.household})
