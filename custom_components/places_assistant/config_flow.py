"""Config and options flow for Places Assistant."""

from __future__ import annotations

from typing import Any

import voluptuous as vol

from homeassistant.config_entries import (
    ConfigEntry,
    ConfigFlow,
    ConfigFlowResult,
    OptionsFlow,
)
from homeassistant.core import callback
from homeassistant.helpers import selector

from .const import (
    CONF_FALLBACK_NOTIFY,
    CONF_PROXIMITY_COOLDOWN,
    CONF_PROXIMITY_ENABLED,
    CONF_PROXIMITY_RADIUS,
    DOMAIN,
)
from .coordinator import get_options


class PlacesAssistantConfigFlow(ConfigFlow, domain=DOMAIN):
    """Handle the initial setup."""

    VERSION = 1

    async def async_step_user(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        if self._async_current_entries():
            return self.async_abort(reason="single_instance_allowed")
        if user_input is None:
            return self.async_show_form(step_id="user", data_schema=vol.Schema({}))
        return self.async_create_entry(title="Places Assistant", data={})

    @staticmethod
    @callback
    def async_get_options_flow(config_entry: ConfigEntry) -> OptionsFlow:
        return PlacesAssistantOptionsFlow()


class PlacesAssistantOptionsFlow(OptionsFlow):
    """Handle settings changes."""

    async def async_step_init(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        if user_input is not None:
            data = dict(user_input)
            for key in (CONF_PROXIMITY_RADIUS, CONF_PROXIMITY_COOLDOWN):
                if key in data:
                    data[key] = int(data[key])
            if CONF_FALLBACK_NOTIFY in data and isinstance(data[CONF_FALLBACK_NOTIFY], str):
                data[CONF_FALLBACK_NOTIFY] = data[CONF_FALLBACK_NOTIFY].strip()
            return self.async_create_entry(title="", data=data)

        return self.async_show_form(step_id="init", data_schema=self._build_schema())

    def _build_schema(self) -> vol.Schema:
        opts = get_options(self.config_entry)

        def sv(key: str) -> dict[str, Any]:
            return {"suggested_value": opts.get(key)}

        return vol.Schema(
            {
                vol.Optional(
                    CONF_PROXIMITY_ENABLED, description=sv(CONF_PROXIMITY_ENABLED)
                ): selector.BooleanSelector(),
                vol.Optional(
                    CONF_PROXIMITY_RADIUS, description=sv(CONF_PROXIMITY_RADIUS)
                ): selector.NumberSelector(
                    selector.NumberSelectorConfig(
                        min=50,
                        max=2000,
                        step=50,
                        mode=selector.NumberSelectorMode.BOX,
                        unit_of_measurement="m",
                    )
                ),
                vol.Optional(
                    CONF_PROXIMITY_COOLDOWN, description=sv(CONF_PROXIMITY_COOLDOWN)
                ): selector.NumberSelector(
                    selector.NumberSelectorConfig(
                        min=1,
                        max=168,
                        step=1,
                        mode=selector.NumberSelectorMode.BOX,
                        unit_of_measurement="h",
                    )
                ),
                vol.Optional(
                    CONF_FALLBACK_NOTIFY, description=sv(CONF_FALLBACK_NOTIFY)
                ): selector.TextSelector(),
            }
        )
