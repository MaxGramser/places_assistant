"""Constants for the Places Assistant integration."""

from __future__ import annotations

from typing import Any, Final

DOMAIN: Final = "places_assistant"

STORAGE_VERSION: Final = 1
STORAGE_KEY: Final = "places_assistant.data"

# Frontend panel / static
URL_BASE: Final = "/places_assistant_static"

# Keep in sync with manifest.json; busts panel/card browser caches.
VERSION: Final = "0.2.1"
PANEL_URL_PATH: Final = "places-assistant"
PANEL_TITLE: Final = "Plekken"
PANEL_TITLE_EN: Final = "Places"
PANEL_ICON: Final = "mdi:map-marker-star"
PANEL_WEBCOMPONENT: Final = "places-assistant-panel"

# Dispatcher signal fired whenever places/lists/household data change
SIGNAL_UPDATED: Final = "places_assistant_updated"

# Place types. Internal identifiers are English; the panel translates labels.
TYPE_RESTAURANT: Final = "restaurant"
TYPE_CAFE_BAR: Final = "cafe_bar"
TYPE_SIGHT: Final = "sight"
TYPE_ACTIVITY: Final = "activity"
TYPE_NATURE: Final = "nature"
TYPE_SHOP: Final = "shop"
TYPE_HOTEL: Final = "hotel"
TYPE_OTHER: Final = "other"
PLACE_TYPES: Final = {
    TYPE_RESTAURANT: {"icon": "mdi:silverware-fork-knife", "color": "#f97316"},
    TYPE_CAFE_BAR: {"icon": "mdi:glass-cocktail", "color": "#eab308"},
    TYPE_SIGHT: {"icon": "mdi:camera", "color": "#8b5cf6"},
    TYPE_ACTIVITY: {"icon": "mdi:ticket", "color": "#ec4899"},
    TYPE_NATURE: {"icon": "mdi:pine-tree", "color": "#22c55e"},
    TYPE_SHOP: {"icon": "mdi:shopping-outline", "color": "#06b6d4"},
    TYPE_HOTEL: {"icon": "mdi:bed", "color": "#3b82f6"},
    TYPE_OTHER: {"icon": "mdi:map-marker", "color": "#64748b"},
}
DEFAULT_TYPE: Final = TYPE_OTHER

# Backend-rendered type labels (notifications); the panel translates itself.
TYPE_LABELS: Final = {
    "nl": {
        TYPE_RESTAURANT: "Restaurant",
        TYPE_CAFE_BAR: "Café / bar",
        TYPE_SIGHT: "Bezienswaardigheid",
        TYPE_ACTIVITY: "Activiteit",
        TYPE_NATURE: "Natuur",
        TYPE_SHOP: "Winkel",
        TYPE_HOTEL: "Overnachting",
        TYPE_OTHER: "Overig",
    },
    "en": {
        TYPE_RESTAURANT: "Restaurant",
        TYPE_CAFE_BAR: "Café / bar",
        TYPE_SIGHT: "Sight",
        TYPE_ACTIVITY: "Activity",
        TYPE_NATURE: "Nature",
        TYPE_SHOP: "Shop",
        TYPE_HOTEL: "Stay",
        TYPE_OTHER: "Other",
    },
}

# Palette offered for list colors (the panel shows these as swatches; any
# hex value is accepted, this is just the default rotation).
LIST_COLORS: Final = [
    "#6366f1",
    "#f97316",
    "#22c55e",
    "#ec4899",
    "#eab308",
    "#06b6d4",
    "#8b5cf6",
    "#ef4444",
    "#14b8a6",
    "#f59e0b",
]

# Config / options
CONF_PROXIMITY_ENABLED: Final = "proximity_enabled"
CONF_PROXIMITY_RADIUS: Final = "proximity_radius"
CONF_PROXIMITY_COOLDOWN: Final = "proximity_cooldown_hours"
CONF_FALLBACK_NOTIFY: Final = "fallback_notify_service"

DEFAULT_PROXIMITY_ENABLED: Final = True
DEFAULT_PROXIMITY_RADIUS: Final = 250  # meters
DEFAULT_PROXIMITY_COOLDOWN: Final = 18  # hours

# Events
EVENT_PLACE_ADDED: Final = "places_assistant_place_added"
EVENT_PLACE_REMOVED: Final = "places_assistant_place_removed"
EVENT_VISITED: Final = "places_assistant_visited"
EVENT_NEARBY: Final = "places_assistant_nearby"

# Where place coordinates came from.
GEO_AUTO: Final = "auto"      # first Nominatim hit for the address/name
GEO_MANUAL: Final = "manual"  # user picked a candidate / map click
GEO_GMAPS: Final = "gmaps"    # extracted from a pasted Google Maps link

MAX_PRICE: Final = 4  # € .. €€€€
MAX_RATING: Final = 5  # 1..5 stars


def resolve_language(hass) -> str:
    """"nl" if Home Assistant's language is Dutch, "en" for anything else.

    Places Assistant only ships nl/en text, so any other configured HA
    language (or none at all) falls back to English rather than Dutch.
    """
    raw = (getattr(hass.config, "language", None) or "").split("-")[0].lower()
    return "nl" if raw == "nl" else "en"


def type_label(place_type: str, lang: str) -> str:
    """Server-rendered type label (notifications)."""
    table = TYPE_LABELS.get(lang) or TYPE_LABELS["en"]
    return table.get(place_type, place_type)


def gmaps_link(place: dict[str, Any]) -> str:
    """Google Maps link for a place: the original pasted link when we have
    one, otherwise a search link built from coordinates or name."""
    if place.get("gmaps_url"):
        return place["gmaps_url"]
    lat, lon = place.get("latitude"), place.get("longitude")
    if lat is not None and lon is not None:
        return f"https://www.google.com/maps/search/?api=1&query={lat},{lon}"
    from urllib.parse import quote_plus

    return (
        "https://www.google.com/maps/search/?api=1&query="
        + quote_plus(place.get("name") or "")
    )


def localized(strings: dict[str, dict[str, str]], lang: str, key: str, **kwargs: Any) -> str:
    """Format ``key`` from a per-file nl/en STRINGS dict for ``lang``."""
    return strings[lang][key].format(**kwargs)


# Error strings identical across services.py and websocket_api.py (both raise
# them for the same conditions), kept in one place to avoid drift.
_SHARED_STRINGS: dict[str, dict[str, str]] = {
    "nl": {
        "not_configured": "Places Assistant is niet (meer) geconfigureerd.",
        "not_loaded": "Places Assistant niet geladen.",
        "place_not_found": "Plek {id} niet gevonden.",
        "list_not_found": "Lijst {id} niet gevonden.",
        "visit_not_found": "Bezoek {id} niet gevonden.",
        "name_required": "Een naam is verplicht.",
        "geocode_failed": "Adres opzoeken is mislukt: {reason}",
        "gmaps_failed": "Google Maps-link lezen is mislukt: {reason}",
        "no_match": "Geen plek gevonden die aan de filters voldoet.",
    },
    "en": {
        "not_configured": "Places Assistant is not configured (anymore).",
        "not_loaded": "Places Assistant not loaded.",
        "place_not_found": "Place {id} not found.",
        "list_not_found": "List {id} not found.",
        "visit_not_found": "Visit {id} not found.",
        "name_required": "A name is required.",
        "geocode_failed": "Address lookup failed: {reason}",
        "gmaps_failed": "Reading the Google Maps link failed: {reason}",
        "no_match": "No place matches the given filters.",
    },
}


def shared_text(hass, key: str, **kwargs: Any) -> str:
    """nl/en text for an error shared by services.py and websocket_api.py."""
    return localized(_SHARED_STRINGS, resolve_language(hass), key, **kwargs)
