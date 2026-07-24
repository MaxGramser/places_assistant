"""The Places Assistant integration."""

from __future__ import annotations

import logging
from pathlib import Path

from homeassistant.components import frontend, panel_custom
from homeassistant.components.http import StaticPathConfig
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import Platform
from homeassistant.core import HomeAssistant

from .const import (
    DOMAIN,
    PANEL_ICON,
    PANEL_TITLE,
    PANEL_TITLE_EN,
    PANEL_URL_PATH,
    PANEL_WEBCOMPONENT,
    URL_BASE,
    VERSION,
    resolve_language,
)
from .coordinator import PlacesRuntime
from .services import async_setup_services, async_unload_services
from .store import PlacesStore
from .websocket_api import async_register_websocket

_LOGGER = logging.getLogger(__name__)

PLATFORMS: list[Platform] = [
    Platform.CALENDAR,
    Platform.GEO_LOCATION,
    Platform.SENSOR,
]

_STATIC_REGISTERED = "static_registered"


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Set up Places Assistant from a config entry."""
    domain_data = hass.data.setdefault(DOMAIN, {})

    store = PlacesStore(hass)
    await store.async_load()
    runtime = PlacesRuntime(hass, entry, store)
    domain_data[entry.entry_id] = runtime

    await _async_register_static(hass)
    await _async_register_panel(hass)
    async_setup_services(hass)
    async_register_websocket(hass)

    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)

    runtime.async_setup_proximity()
    entry.async_on_unload(runtime.async_teardown_proximity)

    entry.async_on_unload(entry.add_update_listener(_async_update_listener))
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Unload a config entry."""
    unloaded = await hass.config_entries.async_unload_platforms(entry, PLATFORMS)
    if unloaded:
        hass.data[DOMAIN].pop(entry.entry_id, None)
        if PANEL_URL_PATH in hass.data.get(frontend.DATA_PANELS, {}):
            frontend.async_remove_panel(hass, PANEL_URL_PATH)
        remaining = [k for k in hass.data[DOMAIN] if k != _STATIC_REGISTERED]
        if not remaining:
            async_unload_services(hass)
    return unloaded


async def _async_update_listener(hass: HomeAssistant, entry: ConfigEntry) -> None:
    """Reload when options change (re-reads proximity settings)."""
    await hass.config_entries.async_reload(entry.entry_id)


async def _async_register_static(hass: HomeAssistant) -> None:
    if hass.data[DOMAIN].get(_STATIC_REGISTERED):
        return
    panel_dir = Path(__file__).parent / "panel"
    await hass.http.async_register_static_paths(
        [
            StaticPathConfig(
                f"{URL_BASE}/panel.js", str(panel_dir / "places-assistant-panel.js"), False
            ),
            StaticPathConfig(
                f"{URL_BASE}/nearby.js", str(panel_dir / "nearby-card.js"), False
            ),
            # Vendored Leaflet (map engine). Static & versioned → cacheable.
            StaticPathConfig(
                f"{URL_BASE}/leaflet.js", str(panel_dir / "vendor" / "leaflet.js"), True
            ),
            StaticPathConfig(
                f"{URL_BASE}/leaflet.css", str(panel_dir / "vendor" / "leaflet.css"), True
            ),
            StaticPathConfig(f"{URL_BASE}/fonts", str(panel_dir / "fonts"), True),
        ]
    )
    # Load the shared nearby card on every frontend page, so users can add
    # `custom:nearby-assistant-card` without registering resources. People
    # Assistant ships the same file; its guards keep a double load harmless.
    frontend.add_extra_js_url(hass, f"{URL_BASE}/nearby.js?v={VERSION}")
    hass.data[DOMAIN][_STATIC_REGISTERED] = True


async def _async_register_panel(hass: HomeAssistant) -> None:
    if PANEL_URL_PATH in hass.data.get(frontend.DATA_PANELS, {}):
        return
    sidebar_title = PANEL_TITLE if resolve_language(hass) == "nl" else PANEL_TITLE_EN
    await panel_custom.async_register_panel(
        hass,
        frontend_url_path=PANEL_URL_PATH,
        webcomponent_name=PANEL_WEBCOMPONENT,
        module_url=f"{URL_BASE}/panel.js?v={VERSION}",
        sidebar_title=sidebar_title,
        sidebar_icon=PANEL_ICON,
        require_admin=False,
        config={},
        embed_iframe=False,
    )
