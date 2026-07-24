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

from .geocode import (
    GeocodeError,
    async_geocode,
    async_reverse_geocode,
)

_LOGGER = logging.getLogger(__name__)

# Hosts that are (or can be) shortened links needing a redirect follow.
_SHORT_HOSTS = ("maps.app.goo.gl", "goo.gl", "g.co")

# Place coordinates embedded in the data blob: the LAST !3d..!4d.. pair is
# the place itself (earlier pairs can be search/viewport related).
_RE_BANG = re.compile(r"!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)")
_RE_AT = re.compile(r"/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)")
_RE_COORD_PAIR = re.compile(r"^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$")

# Viewport coordinates in the maps page itself; the shape is
# APP_INITIALIZATION_STATE=[[[<zoomish>, <LON>, <LAT>], ...
# Used as fallback for share links whose URL carries no !3d!4d/@ pair.
_RE_APPINIT = re.compile(
    r"APP_INITIALIZATION_STATE=\[\[\[-?\d+(?:\.\d+)?,(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)\]"
)

# Browser-like headers for fetching the maps page; the SOCS/CONSENT cookies
# skip the EU consent interstitial (verified 2026-07: with them the real
# page is served, without them a consent redirect).
_PAGE_HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
        "(KHTML, like Gecko) Chrome/126.0 Safari/537.36"
    ),
    "Accept-Language": "nl,en;q=0.8",
    "Cookie": "SOCS=CAI; CONSENT=YES+cb.20240101-00-p0.nl+FX+410",
}

# OSM (category, type) -> Places Assistant place type. Only confident
# matches; anything else leaves the type for the user to pick.
_OSM_AMENITY = {
    "restaurant": "restaurant", "fast_food": "restaurant", "food_court": "restaurant",
    "cafe": "cafe_bar", "bar": "cafe_bar", "pub": "cafe_bar",
    "biergarten": "cafe_bar", "ice_cream": "cafe_bar", "nightclub": "cafe_bar",
    "theatre": "activity", "cinema": "activity", "arts_centre": "activity",
    "casino": "activity", "events_venue": "activity",
    "place_of_worship": "sight", "fountain": "sight", "townhall": "sight",
    "monastery": "sight",
    "marketplace": "shop",
}
_OSM_TOURISM = {
    "hotel": "hotel", "hostel": "hotel", "guest_house": "hotel",
    "apartment": "hotel", "chalet": "hotel", "motel": "hotel",
    "camp_site": "hotel", "caravan_site": "hotel", "alpine_hut": "hotel",
    "museum": "sight", "gallery": "sight", "attraction": "sight",
    "viewpoint": "sight", "artwork": "sight",
    "zoo": "activity", "theme_park": "activity", "aquarium": "activity",
    "picnic_site": "nature",
}
_OSM_LEISURE_NATURE = {
    "park", "garden", "nature_reserve", "dog_park", "beach_resort",
}


def osm_place_type(category: str, osm_type: str) -> str | None:
    """Best-effort mapping of an OSM object onto our place types."""
    category = (category or "").lower()
    osm_type = (osm_type or "").lower()
    if category == "amenity":
        return _OSM_AMENITY.get(osm_type)
    if category == "tourism":
        return _OSM_TOURISM.get(osm_type)
    if category == "shop":
        return "shop"
    if category == "leisure":
        return "nature" if osm_type in _OSM_LEISURE_NATURE else "activity"
    if category in ("natural", "waterway", "water"):
        return "nature"
    if category == "historic":
        return "sight"
    if category == "boundary" and osm_type == "protected_area":
        return "nature"
    return None


def compose_address(addr: dict[str, Any] | None) -> str:
    """Structured address dict -> one editable line for the address field."""
    if not addr:
        return ""
    street = str(addr.get("street") or "").strip()
    postal = str(addr.get("postal_code") or "").strip()
    city = str(addr.get("city") or "").strip()
    country = str(addr.get("country") or "").strip()
    locality = " ".join(part for part in (postal, city) if part)
    parts = [part for part in (street, locality) if part]
    if country and country.lower() not in ("nederland", "netherlands"):
        parts.append(country)
    return ", ".join(parts)


def page_coords(html: str) -> tuple[float, float] | None:
    """Pull the map centre out of a Google Maps page (lat, lon)."""
    m = _RE_APPINIT.search(html or "")
    if not m:
        return None
    lon, lat = float(m.group(1)), float(m.group(2))
    return (lat, lon) if _valid(lat, lon) else None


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


async def _fetch_page(hass: HomeAssistant, url: str) -> tuple[str, str]:
    """GET a maps URL following redirects -> (final_url, html)."""
    session = async_get_clientsession(hass)
    try:
        resp = await session.get(
            url, allow_redirects=True, timeout=15, headers=_PAGE_HEADERS
        )
        final_url = str(resp.url)
        html = await resp.text(errors="replace")
    except Exception as err:  # noqa: BLE001 — network errors vary widely
        raise GmapsError(str(err)) from err
    # EU consent interstitial: the real URL hides in ?continue= (the cookie
    # in _PAGE_HEADERS normally prevents this; belt and braces).
    parsed = urlparse(final_url)
    if "consent." in (parsed.netloc or ""):
        cont = parse_qs(parsed.query or "").get("continue")
        if cont:
            return cont[0], ""
    return final_url, html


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

    final_url, html = url, None
    if _needs_resolve(url):
        final_url, html = await _fetch_page(hass, url)

    result = parse_gmaps_url(final_url)

    # Some share links carry no coordinates in the URL at all (only an
    # opaque place id); the page's own map centre then pins it down.
    host = (urlparse(final_url).netloc or "").lower()
    if result["latitude"] is None and "google." in host:
        if html is None:
            try:
                final_url, html = await _fetch_page(hass, final_url)
                if not result["name"]:
                    result.update(
                        {k: v for k, v in parse_gmaps_url(final_url).items() if v}
                    )
            except GmapsError:
                html = ""
        pair = page_coords(html or "")
        if pair:
            result["latitude"], result["longitude"] = pair

    result["url"] = final_url
    return result


async def async_enrich_gmaps(hass: HomeAssistant, result: dict[str, Any]) -> dict[str, Any]:
    """Fill address + place type via OSM around the parsed link.

    Strategy: a name + pin -> bounded POI search around the pin (the POI's
    classification and address beat everything); otherwise reverse-geocode
    the pin for the address; a nameless/pinless search link falls back to a
    plain geocode of the query text.
    """
    result.setdefault("address", "")
    result.setdefault("type", None)
    lat, lon = result.get("latitude"), result.get("longitude")
    name = (result.get("name") or "").strip()
    hit = None

    if lat is not None and name:
        box = (lon - 0.02, lat + 0.02, lon + 0.02, lat - 0.02)
        try:
            hits = await async_geocode(hass, name, limit=1, viewbox=box, bounded=True)
            hit = hits[0] if hits else None
        except GeocodeError as err:
            _LOGGER.debug("bounded search failed: %s", err)

    if lat is not None and hit is None:
        try:
            hit = await async_reverse_geocode(hass, lat, lon)
        except GeocodeError as err:
            _LOGGER.debug("reverse geocode failed: %s", err)

    if lat is None and result.get("query"):
        try:
            hits = await async_geocode(hass, result["query"], limit=1)
            hit = hits[0] if hits else None
        except GeocodeError as err:
            _LOGGER.debug("query geocode failed: %s", err)
        if hit:
            result["latitude"] = hit["latitude"]
            result["longitude"] = hit["longitude"]

    if hit:
        result["address"] = compose_address(hit.get("address"))
        ptype = osm_place_type(hit.get("osm_category"), hit.get("osm_type"))
        if ptype:
            result["type"] = ptype
        # A nameless link (coordinate pin) can borrow the POI's name.
        if not name and hit.get("name"):
            result["name"] = hit["name"]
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
