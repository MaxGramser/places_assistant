"""Google Maps link parsing and Google Takeout import.

Pure string/CSV/JSON parsing lives in module-level functions (unit-testable
without HA); only short-link resolution needs the network.
"""

from __future__ import annotations

import csv
import io
import json
import logging
import re
from typing import Any
from urllib.parse import parse_qs, unquote, unquote_plus, urlparse

from homeassistant.core import HomeAssistant
from homeassistant.helpers.aiohttp_client import async_get_clientsession

_LOGGER = logging.getLogger(__name__)

# Hosts that are (or can be) shortened links needing a redirect follow.
_SHORT_HOSTS = ("maps.app.goo.gl", "goo.gl", "g.co")

# Place coordinates embedded in the data blob: the LAST !3d..!4d.. pair is
# the place itself (earlier pairs can be search/viewport related).
_RE_BANG = re.compile(r"!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)")
_RE_AT = re.compile(r"/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)")
_RE_COORD_PAIR = re.compile(r"^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$")


class GmapsError(Exception):
    """The link could not be read/resolved."""


def _valid(lat: float, lon: float) -> bool:
    return -90.0 <= lat <= 90.0 and -180.0 <= lon <= 180.0


def _coord_pair(text: str) -> tuple[float, float] | None:
    m = _RE_COORD_PAIR.match(unquote_plus(text or ""))
    if not m:
        return None
    lat, lon = float(m.group(1)), float(m.group(2))
    return (lat, lon) if _valid(lat, lon) else None


def _clean_name(segment: str) -> str:
    name = unquote(segment or "").replace("+", " ").strip()
    return re.sub(r"\s+", " ", name)


def parse_gmaps_url(url: str) -> dict[str, Any]:
    """Extract name/coordinates/query from a full Google Maps URL.

    Returns {"name", "latitude", "longitude", "query"}; missing parts are
    None/empty. ``query`` is a text to geocode when no coordinates were
    found (e.g. a search link or a Takeout CSV place link).
    """
    result: dict[str, Any] = {
        "name": "",
        "latitude": None,
        "longitude": None,
        "query": "",
    }
    url = (url or "").strip()
    if not url:
        return result
    parsed = urlparse(url)
    path = parsed.path or ""
    full = unquote(url)

    # Name: /maps/place/<name>/ segment when present.
    m = re.search(r"/maps/place/([^/@?]+)", path)
    if m:
        result["name"] = _clean_name(m.group(1))

    # Coordinates: place-level !3d..!4d.. beats the @viewport centre.
    bangs = _RE_BANG.findall(full)
    if bangs:
        lat, lon = float(bangs[-1][0]), float(bangs[-1][1])
        if _valid(lat, lon):
            result["latitude"], result["longitude"] = lat, lon
    if result["latitude"] is None:
        m = _RE_AT.search(full)
        if m:
            lat, lon = float(m.group(1)), float(m.group(2))
            if _valid(lat, lon):
                result["latitude"], result["longitude"] = lat, lon

    # q= / query= parameters: either "lat,lon" or a search text.
    params = parse_qs(parsed.query or "")
    for key in ("q", "query", "destination"):
        for value in params.get(key, []):
            pair = _coord_pair(value)
            if pair and result["latitude"] is None:
                result["latitude"], result["longitude"] = pair
            elif not pair and not result["name"]:
                result["name"] = _clean_name(value)

    # /maps/search/<text or lat,lon> path form.
    m = re.search(r"/maps/search/([^/@?]+)", path)
    if m:
        pair = _coord_pair(m.group(1))
        if pair and result["latitude"] is None:
            result["latitude"], result["longitude"] = pair
        elif not pair and not result["name"]:
            result["name"] = _clean_name(m.group(1))

    if result["latitude"] is None and result["name"]:
        result["query"] = result["name"]
    return result


def _needs_resolve(url: str) -> bool:
    host = (urlparse(url).netloc or "").lower()
    return any(host == h or host.endswith("." + h) for h in _SHORT_HOSTS)


async def async_resolve_gmaps(hass: HomeAssistant, url: str) -> dict[str, Any]:
    """Parse a Google Maps link, following short-link redirects if needed.

    Returns {"name", "latitude", "longitude", "query", "url"} where ``url``
    is the final (long) Google Maps URL worth storing on the place.
    """
    url = (url or "").strip()
    if not url:
        raise GmapsError("empty url")
    if not re.match(r"^https?://", url):
        url = "https://" + url

    final_url = url
    if _needs_resolve(url):
        session = async_get_clientsession(hass)
        try:
            resp = await session.get(url, allow_redirects=True, timeout=15)
            final_url = str(resp.url)
            resp.close()
        except Exception as err:  # noqa: BLE001 — network errors vary widely
            raise GmapsError(str(err)) from err
        # EU consent interstitial: the real URL hides in ?continue=
        parsed = urlparse(final_url)
        if "consent." in (parsed.netloc or ""):
            cont = parse_qs(parsed.query or "").get("continue")
            if cont:
                final_url = cont[0]

    result = parse_gmaps_url(final_url)
    result["url"] = final_url
    return result


# ------------------------------------------------------------------ Takeout


def parse_takeout(text: str) -> list[dict[str, Any]]:
    """Parse a Google Takeout export into import candidates.

    Supports both formats Google ships for saved places:
    - ``Saved Places.json`` (GeoJSON with coordinates), and
    - per-list CSVs (``Title,Note,URL`` — usually without coordinates;
      those candidates get a ``query`` for later geocoding).

    Every candidate: {"name", "latitude", "longitude", "address",
    "gmaps_url", "notes", "query"}.
    """
    text = (text or "").strip()
    if not text:
        return []
    if text.lstrip()[:1] in ("{", "["):
        try:
            return _parse_takeout_json(json.loads(text))
        except (json.JSONDecodeError, TypeError, AttributeError):
            return []
    return _parse_takeout_csv(text)


def _candidate(
    name: str,
    lat: Any = None,
    lon: Any = None,
    address: str = "",
    gmaps_url: str = "",
    notes: str = "",
) -> dict[str, Any] | None:
    name = re.sub(r"\s+", " ", str(name or "").strip())
    if not name:
        return None
    try:
        lat = float(lat) if lat is not None else None
        lon = float(lon) if lon is not None else None
    except (TypeError, ValueError):
        lat = lon = None
    if lat is not None and lon is not None and not _valid(lat, lon):
        lat = lon = None
    query = ""
    if lat is None:
        query = f"{name}, {address}" if address else name
    return {
        "name": name,
        "latitude": lat,
        "longitude": lon,
        "address": str(address or "").strip(),
        "gmaps_url": str(gmaps_url or "").strip(),
        "notes": str(notes or "").strip(),
        "query": query,
    }


def _parse_takeout_json(data: Any) -> list[dict[str, Any]]:
    features = data.get("features") if isinstance(data, dict) else data
    if not isinstance(features, list):
        return []
    out: list[dict[str, Any]] = []
    for feature in features:
        if not isinstance(feature, dict):
            continue
        props = feature.get("properties") or {}
        loc = props.get("location") or props.get("Location") or {}
        name = (
            loc.get("name")
            or loc.get("business_name")
            or props.get("Title")
            or props.get("title")
            or ""
        )
        lat = lon = None
        geometry = feature.get("geometry") or {}
        coords = geometry.get("coordinates")
        if isinstance(coords, (list, tuple)) and len(coords) >= 2:
            lon, lat = coords[0], coords[1]
        geo = loc.get("geo_coordinates") or {}
        if lat is None and isinstance(geo, dict):
            lat, lon = geo.get("latitude"), geo.get("longitude")
        cand = _candidate(
            name,
            lat,
            lon,
            address=loc.get("address") or "",
            gmaps_url=props.get("google_maps_url") or props.get("Google Maps URL") or "",
            notes=props.get("Comment") or props.get("comment") or "",
        )
        if cand:
            out.append(cand)
    return out


def _parse_takeout_csv(text: str) -> list[dict[str, Any]]:
    out: list[dict[str, Any]] = []
    try:
        reader = csv.reader(io.StringIO(text))
        rows = list(reader)
    except csv.Error:
        return []
    if not rows:
        return []
    header = [str(h or "").strip().lower() for h in rows[0]]

    def col(*names: str) -> int | None:
        for name in names:
            if name in header:
                return header.index(name)
        return None

    i_title = col("title", "titel", "name", "naam")
    i_note = col("note", "notitie", "comment", "opmerking")
    i_url = col("url")
    if i_title is None:
        return []
    for row in rows[1:]:
        if not row or i_title >= len(row):
            continue
        url = row[i_url].strip() if i_url is not None and i_url < len(row) else ""
        note = row[i_note].strip() if i_note is not None and i_note < len(row) else ""
        parsed = parse_gmaps_url(url) if url else {}
        cand = _candidate(
            row[i_title],
            parsed.get("latitude"),
            parsed.get("longitude"),
            gmaps_url=url,
            notes=note,
        )
        if cand:
            out.append(cand)
    return out
