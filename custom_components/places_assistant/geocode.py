"""Address/name geocoding via OSM Nominatim (free, no API key)."""

from __future__ import annotations

import asyncio
import logging
from typing import Any

from homeassistant.core import HomeAssistant
from homeassistant.helpers.aiohttp_client import async_get_clientsession

_LOGGER = logging.getLogger(__name__)

_ENDPOINT = "https://nominatim.openstreetmap.org/search"
# Nominatim's usage policy requires an identifying User-Agent and at most
# one request per second; the lock serialises calls to respect that.
_HEADERS = {
    "User-Agent": "PlacesAssistant/0.1 (Home Assistant custom integration; "
    "https://github.com/MaxGramser/places_assistant)"
}
_lock = asyncio.Lock()


class GeocodeError(Exception):
    """Lookup failed (network, rate limit, bad response)."""


def parse_results(data: Any) -> list[dict[str, Any]]:
    """Reduce a Nominatim response to what the panel needs."""
    results: list[dict[str, Any]] = []
    if not isinstance(data, list):
        return results
    for row in data:
        try:
            results.append(
                {
                    "latitude": float(row["lat"]),
                    "longitude": float(row["lon"]),
                    "label": str(row.get("display_name") or ""),
                }
            )
        except (KeyError, TypeError, ValueError):
            continue
    return results


async def async_geocode(
    hass: HomeAssistant, query: str, limit: int = 4
) -> list[dict[str, Any]]:
    """Look up location candidates for ``query`` (best match first)."""
    query = (query or "").strip()
    if not query:
        return []
    session = async_get_clientsession(hass)
    async with _lock:
        try:
            resp = await session.get(
                _ENDPOINT,
                params={"q": query, "format": "jsonv2", "limit": str(limit)},
                headers=_HEADERS,
                timeout=15,
            )
            data = await resp.json(content_type=None)
        except Exception as err:  # noqa: BLE001 — network errors vary widely
            raise GeocodeError(str(err)) from err
        await asyncio.sleep(1)  # stay under Nominatim's 1 req/s policy
    if isinstance(data, dict) and data.get("error"):
        raise GeocodeError(str(data["error"]))
    return parse_results(data)
