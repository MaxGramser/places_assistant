"""Address/name geocoding via OSM Nominatim (free, no API key)."""

from __future__ import annotations

import asyncio
import logging
from typing import Any

from homeassistant.core import HomeAssistant
from homeassistant.helpers.aiohttp_client import async_get_clientsession

_LOGGER = logging.getLogger(__name__)

_SEARCH_ENDPOINT = "https://nominatim.openstreetmap.org/search"
_REVERSE_ENDPOINT = "https://nominatim.openstreetmap.org/reverse"
# Nominatim's usage policy requires an identifying User-Agent and at most
# one request per second; the lock serialises calls to respect that.
_HEADERS = {
    "User-Agent": "PlacesAssistant/0.1 (Home Assistant custom integration; "
    "https://github.com/MaxGramser/places_assistant)"
}
_lock = asyncio.Lock()


class GeocodeError(Exception):
    """Lookup failed (network, rate limit, bad response)."""


def structured_address(addr: Any) -> dict[str, str]:
    """Map Nominatim's address breakdown onto simple form fields."""
    if not isinstance(addr, dict):
        return {}
    road = str(addr.get("road") or addr.get("pedestrian") or addr.get("square") or "")
    number = str(addr.get("house_number") or "")
    city = str(
        addr.get("city")
        or addr.get("town")
        or addr.get("village")
        or addr.get("hamlet")
        or addr.get("municipality")
        or ""
    )
    fields = {
        "street": f"{road} {number}".strip(),
        "postal_code": str(addr.get("postcode") or ""),
        "city": city,
        "country": str(addr.get("country") or ""),
    }
    return {key: value for key, value in fields.items() if value}


def _row_to_result(row: Any) -> dict[str, Any] | None:
    try:
        return {
            "latitude": float(row["lat"]),
            "longitude": float(row["lon"]),
            "label": str(row.get("display_name") or ""),
            "name": str(row.get("name") or ""),
            "address": structured_address(row.get("address")),
            # OSM classification (e.g. tourism/museum); consumers map this
            # onto their own type vocabulary.
            "osm_category": str(row.get("category") or row.get("class") or ""),
            "osm_type": str(row.get("type") or ""),
        }
    except (KeyError, TypeError, ValueError):
        return None


def parse_results(data: Any) -> list[dict[str, Any]]:
    """Reduce a Nominatim search response to what callers need."""
    results: list[dict[str, Any]] = []
    if not isinstance(data, list):
        return results
    for row in data:
        result = _row_to_result(row)
        if result:
            results.append(result)
    return results


async def _request(hass: HomeAssistant, endpoint: str, params: dict[str, str]) -> Any:
    session = async_get_clientsession(hass)
    async with _lock:
        try:
            resp = await session.get(endpoint, params=params, headers=_HEADERS, timeout=15)
            data = await resp.json(content_type=None)
        except Exception as err:  # noqa: BLE001 — network errors vary widely
            raise GeocodeError(str(err)) from err
        await asyncio.sleep(1)  # stay under Nominatim's 1 req/s policy
    if isinstance(data, dict) and data.get("error"):
        raise GeocodeError(str(data["error"]))
    return data


async def async_geocode(
    hass: HomeAssistant,
    query: str,
    limit: int = 4,
    viewbox: tuple[float, float, float, float] | None = None,
    bounded: bool = False,
) -> list[dict[str, Any]]:
    """Look up location candidates for ``query`` (best match first).

    ``viewbox`` is (left, top, right, bottom); with ``bounded=True`` results
    are restricted to that box — used to find the POI behind a map pin.
    """
    query = (query or "").strip()
    if not query:
        return []
    params = {
        "q": query,
        "format": "jsonv2",
        "limit": str(limit),
        "addressdetails": "1",
    }
    if viewbox is not None:
        params["viewbox"] = ",".join(f"{v:.6f}" for v in viewbox)
        if bounded:
            params["bounded"] = "1"
    return parse_results(await _request(hass, _SEARCH_ENDPOINT, params))


async def async_reverse_geocode(
    hass: HomeAssistant, latitude: float, longitude: float, zoom: int = 18
) -> dict[str, Any] | None:
    """The nearest known object at a coordinate (building/POI level)."""
    data = await _request(
        hass,
        _REVERSE_ENDPOINT,
        {
            "lat": f"{latitude:.7f}",
            "lon": f"{longitude:.7f}",
            "format": "jsonv2",
            "addressdetails": "1",
            "zoom": str(zoom),
        },
    )
    return _row_to_result(data) if isinstance(data, dict) else None
