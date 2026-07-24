/* Nearby Assistant — "people & places nearby" Lovelace card.
   SHARED FILE: an identical copy ships with both People Assistant and
   Places Assistant, and both load it on every dashboard. The guards at the
   bottom make whichever copy loads first win, so the card is never defined
   or listed twice. Keep both copies in sync when editing:
     people-assistant/custom_components/people_assistant/panel/nearby-card.js
     places-assistant/custom_components/places_assistant/panel/nearby-card.js
   The card subscribes to people_assistant/subscribe and
   places_assistant/subscribe independently; a missing integration simply
   drops out, so the card works with either one or both installed. */

const NEARBY_TAG = "nearby-assistant-card";

const NEARBY_STRINGS = {
  nl: {
    defaultTitle: "In de buurt",
    centerHome: "Thuis",
    people: "Mensen",
    places: "Plekken",
    empty: (r) => `Niets binnen ${r} 🤷`,
    notLoaded: "People Assistant of Places Assistant is niet geladen.",
    openPeople: "Open Mensen",
    openPlaces: "Open Plekken",
    route: "Route",
    relations: {
      family: "Familie", friend: "Vriend(in)", acquaintance: "Kennis",
      colleague: "Collega", neighbor: "Buren", other: "Overig",
    },
    types: {
      restaurant: "Restaurant", cafe_bar: "Café / bar", sight: "Bezienswaardigheid",
      activity: "Activiteit", nature: "Natuur", shop: "Winkel",
      hotel: "Overnachting", other: "Overig",
    },
  },
  en: {
    defaultTitle: "Nearby",
    centerHome: "Home",
    people: "People",
    places: "Places",
    empty: (r) => `Nothing within ${r} 🤷`,
    notLoaded: "Neither People Assistant nor Places Assistant is loaded.",
    openPeople: "Open People",
    openPlaces: "Open Places",
    route: "Directions",
    relations: {
      family: "Family", friend: "Friend", acquaintance: "Acquaintance",
      colleague: "Colleague", neighbor: "Neighbors", other: "Other",
    },
    types: {
      restaurant: "Restaurant", cafe_bar: "Café / bar", sight: "Sight",
      activity: "Activity", nature: "Nature", shop: "Shop",
      hotel: "Stay", other: "Other",
    },
  },
};

/* Slider detents: fine steps close by, coarse further out. */
const NEARBY_RADII = [0.25, 0.5, 1, 2, 3, 5, 7.5, 10, 15, 20, 25, 35, 50];

function nearbyEsc(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function nearbyHue(name) {
  let hash = 0;
  for (const ch of String(name || "?")) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return hash % 360;
}

function nearbyInitials(name) {
  const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
  return (parts.length ? parts.map((w) => w[0]).slice(0, 2).join("") : "?").toUpperCase();
}

function nearbyDistance(lat1, lon1, lat2, lon2) {
  const rad = Math.PI / 180;
  const dLat = (lat2 - lat1) * rad;
  const dLon = (lon2 - lon1) * rad;
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLon / 2) ** 2;
  return 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function nearbyBearing(lat1, lon1, lat2, lon2) {
  const rad = Math.PI / 180;
  const dLon = (lon2 - lon1) * rad;
  const y = Math.sin(dLon) * Math.cos(lat2 * rad);
  const x = Math.cos(lat1 * rad) * Math.sin(lat2 * rad) -
    Math.sin(lat1 * rad) * Math.cos(lat2 * rad) * Math.cos(dLon);
  return Math.atan2(y, x);
}

function nearbyFmt(meters, locale) {
  if (meters < 1000) return `${Math.round(meters / 10) * 10} m`;
  const km = meters / 1000;
  return `${km.toLocaleString(locale, { maximumFractionDigits: km < 10 ? 1 : 0 })} km`;
}

const NEARBY_CSS = `
:host{display:block;}
ha-card{overflow:hidden;}
.head{display:flex;align-items:center;gap:10px;padding:14px 16px 6px;}
.head ha-icon{--mdc-icon-size:22px;color:var(--primary-color);}
.head h2{font-size:16px;font-weight:600;margin:0;flex:1;min-width:0;color:var(--primary-text-color);
  white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.center-sel{max-width:46%;border:1px solid var(--divider-color);border-radius:10px;
  background:var(--card-background-color);color:var(--primary-text-color);
  font:inherit;font-size:13px;padding:5px 8px;outline:none;}
.radar-wrap{display:flex;justify-content:center;padding:4px 16px 0;}
.radar-wrap svg{width:172px;height:172px;display:block;}
.ring{fill:none;stroke:var(--divider-color);stroke-width:1;}
.ring.outer{stroke:color-mix(in srgb,var(--primary-color) 45%,transparent);stroke-dasharray:3 4;}
.radar-home{fill:var(--primary-color);}
.radar-dot{stroke:var(--card-background-color);stroke-width:1.5;cursor:default;}
.slider-row{display:flex;align-items:center;gap:12px;padding:10px 18px 4px;}
.slider-row ha-icon{--mdc-icon-size:18px;color:var(--secondary-text-color);flex:none;}
.slider-row input[type=range]{flex:1;accent-color:var(--primary-color);min-width:0;}
.slider-row .val{flex:none;min-width:52px;text-align:right;font-size:13px;font-weight:700;
  color:var(--primary-color);font-variant-numeric:tabular-nums;}
.chips{display:flex;flex-wrap:wrap;gap:6px;padding:8px 16px 2px;}
.chip{display:inline-flex;align-items:center;gap:5px;border:1px solid var(--divider-color);
  border-radius:999px;background:none;cursor:pointer;padding:4px 10px;font:inherit;
  font-size:12.5px;font-weight:600;color:var(--secondary-text-color);}
.chip ha-icon{--mdc-icon-size:15px;}
.chip.on{border-color:var(--primary-color);color:var(--primary-color);
  background:color-mix(in srgb,var(--primary-color) 10%,transparent);}
.chip.icon-only{padding:4px 7px;}
.chip-sep{width:1px;align-self:stretch;margin:2px 2px;background:var(--divider-color);}
.rows{padding:6px 6px 10px;}
.row{display:flex;align-items:center;gap:12px;padding:7px 10px;border-radius:12px;cursor:pointer;}
.row:hover{background:color-mix(in srgb,var(--primary-color) 8%,transparent);}
.avatar{width:38px;height:38px;border-radius:50%;flex:none;object-fit:cover;display:flex;
  align-items:center;justify-content:center;color:#fff;font-weight:700;font-size:14px;overflow:hidden;}
.place-ic{width:38px;height:38px;border-radius:50%;flex:none;display:flex;align-items:center;
  justify-content:center;color:#fff;}
.place-ic ha-icon{--mdc-icon-size:19px;}
.main{flex:1;min-width:0;}
.name{font-weight:600;font-size:14px;color:var(--primary-text-color);
  white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.sub{font-size:12px;color:var(--secondary-text-color);margin-top:1px;
  white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.dist{flex:none;font-size:12.5px;font-weight:700;border-radius:999px;padding:5px 10px;
  background:color-mix(in srgb,var(--primary-color) 12%,transparent);color:var(--primary-color);
  font-variant-numeric:tabular-nums;}
.route-btn{flex:none;display:flex;align-items:center;justify-content:center;width:30px;height:30px;
  border:none;border-radius:50%;background:none;cursor:pointer;color:var(--secondary-text-color);}
.route-btn:hover{background:color-mix(in srgb,var(--primary-color) 12%,transparent);
  color:var(--primary-color);}
.route-btn ha-icon{--mdc-icon-size:17px;}
.empty{padding:10px 16px 16px;color:var(--secondary-text-color);font-size:13.5px;}
`;

class NearbyAssistantCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._config = {};
    this._people = null;
    this._places = null;
    this._peopleAvail = null;
    this._placesAvail = null;
    this._unsubs = [];
    this._subscribing = false;
    this._radiusIdx = null;
    this._center = "home";
    this._sources = { people: true, places: true };
    this._relFilter = new Set();
    this._typeFilter = new Set();
    this._lastCenterKey = "";
  }

  setConfig(config) {
    this._config = config || {};
    this._render();
  }

  static getStubConfig() {
    return { radius_km: 5, max: 8 };
  }

  static getConfigElement() {
    return document.createElement(`${NEARBY_TAG}-editor`);
  }

  set hass(hass) {
    this._hass = hass;
    if (hass && !this._unsubs.length && !this._subscribing) this._subscribe();
    // Live-follow a person picked as centre: redraw only when they moved.
    const c = this._centerCoords();
    const key = c ? `${c.lat},${c.lon}` : "";
    if (key !== this._lastCenterKey) {
      this._lastCenterKey = key;
      this._renderResults();
    }
  }
  get hass() { return this._hass; }

  connectedCallback() {
    if (this._hass && !this._unsubs.length && !this._subscribing) this._subscribe();
  }

  disconnectedCallback() {
    for (const unsub of this._unsubs) { try { unsub(); } catch (e) {} }
    this._unsubs = [];
  }

  async _subscribe() {
    this._subscribing = true;
    const trySub = async (domain, assign) => {
      try {
        const unsub = await this._hass.connection.subscribeMessage(
          (state) => { assign(state); this._render(); },
          { type: `${domain}/subscribe` }
        );
        this._unsubs.push(unsub);
        return true;
      } catch (e) {
        return false;
      }
    };
    const [pOk, plOk] = await Promise.all([
      trySub("people_assistant", (s) => { this._people = s; }),
      trySub("places_assistant", (s) => { this._places = s; }),
    ]);
    this._peopleAvail = pOk;
    this._placesAvail = plOk;
    this._subscribing = false;
    this._render();
  }

  _lang() {
    const raw = (this._hass && this._hass.language) || "en";
    return String(raw).split("-")[0].toLowerCase() === "nl" ? "nl" : "en";
  }
  _locale() { return this._lang() === "nl" ? "nl-NL" : "en-GB"; }
  t(key, ...args) {
    const v = NEARBY_STRINGS[this._lang()][key];
    return typeof v === "function" ? v(...args) : v;
  }

  /* ---- data ------------------------------------------------------------ */

  _radiusSteps() { return NEARBY_RADII; }

  _radiusKm() {
    if (this._radiusIdx == null) {
      const want = Number(this._config.radius_km) || 5;
      let best = 0;
      NEARBY_RADII.forEach((r, i) => {
        if (Math.abs(r - want) < Math.abs(NEARBY_RADII[best] - want)) best = i;
      });
      this._radiusIdx = best;
    }
    return NEARBY_RADII[this._radiusIdx];
  }

  _radiusLabel() {
    const km = this._radiusKm();
    return km < 1
      ? `${Math.round(km * 1000)} m`
      : `${km.toLocaleString(this._locale(), { maximumFractionDigits: 1 })} km`;
  }

  _showSource(kind) {
    if (kind === "people") {
      return this._config.show_people !== false && this._peopleAvail && this._sources.people;
    }
    return this._config.show_places !== false && this._placesAvail && this._sources.places;
  }

  _centerOptions() {
    const opts = [{ value: "home", label: this.t("centerHome") }];
    if (!this._hass) return opts;
    for (const [id, st] of Object.entries(this._hass.states)) {
      if (!id.startsWith("person.")) continue;
      const a = st.attributes || {};
      if (a.latitude == null || a.longitude == null) continue;
      opts.push({ value: id, label: a.friendly_name || id.slice(7) });
    }
    return opts;
  }

  _centerCoords() {
    if (!this._hass) return null;
    if (this._center !== "home") {
      const st = this._hass.states[this._center];
      const a = st && st.attributes;
      if (a && a.latitude != null && a.longitude != null) {
        return { lat: a.latitude, lon: a.longitude };
      }
    }
    return { lat: this._hass.config.latitude, lon: this._hass.config.longitude };
  }

  _items() {
    const center = this._centerCoords();
    if (!center) return [];
    const maxMeters = this._radiusKm() * 1000;
    const items = [];
    if (this._showSource("people") && this._people) {
      for (const p of this._people.people || []) {
        if (p.latitude == null || p.longitude == null || p.show_on_map === false) continue;
        if (this._relFilter.size && !this._relFilter.has(p.relation)) continue;
        const dist = nearbyDistance(center.lat, center.lon, p.latitude, p.longitude);
        if (dist > maxMeters) continue;
        items.push({
          kind: "person", id: p.id, name: p.name, dist,
          lat: p.latitude, lon: p.longitude,
          bearing: nearbyBearing(center.lat, center.lon, p.latitude, p.longitude),
          relation: p.relation, photo: p.photo,
          sub: [
            (this.t("relations") || {})[p.relation] || p.relation,
            p.address && p.address.city,
          ].filter(Boolean).join(" · "),
          color: `hsl(${nearbyHue(p.name)} 52% 52%)`,
        });
      }
    }
    if (this._showSource("places") && this._places) {
      const types = this._places.types || {};
      for (const pl of this._places.places || []) {
        if (pl.latitude == null || pl.longitude == null || pl.show_on_map === false) continue;
        if (this._typeFilter.size && !this._typeFilter.has(pl.type)) continue;
        const dist = nearbyDistance(center.lat, center.lon, pl.latitude, pl.longitude);
        if (dist > maxMeters) continue;
        const meta = types[pl.type] || {};
        items.push({
          kind: "place", id: pl.id, name: pl.name, dist,
          lat: pl.latitude, lon: pl.longitude,
          bearing: nearbyBearing(center.lat, center.lon, pl.latitude, pl.longitude),
          type: pl.type, icon: meta.icon || "mdi:map-marker",
          gmaps: pl.gmaps,
          sub: [
            (this.t("types") || {})[pl.type] || pl.type,
            pl.address,
          ].filter(Boolean).join(" · "),
          color: meta.color || "#64748b",
        });
      }
    }
    items.sort((a, b) => a.dist - b.dist);
    return items;
  }

  /* ---- render ---------------------------------------------------------- */

  _chipRow() {
    const chips = [];
    const both =
      this._config.show_people !== false && this._peopleAvail &&
      this._config.show_places !== false && this._placesAvail;
    if (both) {
      chips.push(`<button class="chip ${this._sources.people ? "on" : ""}" data-src="people">
        <ha-icon icon="mdi:account-group-outline"></ha-icon>${nearbyEsc(this.t("people"))}</button>`);
      chips.push(`<button class="chip ${this._sources.places ? "on" : ""}" data-src="places">
        <ha-icon icon="mdi:map-marker-multiple-outline"></ha-icon>${nearbyEsc(this.t("places"))}</button>`);
    }
    let sep = both;
    if (this._showSource("people") && this._people) {
      const relMeta = this._people.relations || {};
      const present = new Set((this._people.people || [])
        .filter((p) => p.latitude != null && p.show_on_map !== false)
        .map((p) => p.relation));
      const rels = Object.keys(relMeta).filter((r) => present.has(r));
      if (rels.length > 1) {
        if (sep) { chips.push(`<span class="chip-sep"></span>`); sep = false; }
        for (const r of rels) {
          chips.push(`<button class="chip icon-only ${this._relFilter.has(r) ? "on" : ""}"
            data-rel="${nearbyEsc(r)}" title="${nearbyEsc((this.t("relations") || {})[r] || r)}">
            <ha-icon icon="${nearbyEsc((relMeta[r] || {}).icon || "mdi:account")}"></ha-icon></button>`);
        }
      }
    }
    if (this._showSource("places") && this._places) {
      const typeMeta = this._places.types || {};
      const present = new Set((this._places.places || [])
        .filter((p) => p.latitude != null && p.show_on_map !== false)
        .map((p) => p.type));
      const types = Object.keys(typeMeta).filter((tp) => present.has(tp));
      if (types.length > 1) {
        if (sep || chips.length) chips.push(`<span class="chip-sep"></span>`);
        for (const tp of types) {
          chips.push(`<button class="chip icon-only ${this._typeFilter.has(tp) ? "on" : ""}"
            data-type="${nearbyEsc(tp)}" title="${nearbyEsc((this.t("types") || {})[tp] || tp)}">
            <ha-icon icon="${nearbyEsc((typeMeta[tp] || {}).icon || "mdi:map-marker")}"></ha-icon></button>`);
        }
      }
    }
    return chips.join("");
  }

  _radarSvg(items) {
    const R = 82;
    const dots = items.map((it) => {
      const frac = Math.min(1, it.dist / (this._radiusKm() * 1000));
      const x = Math.sin(it.bearing) * frac * (R - 6);
      const y = -Math.cos(it.bearing) * frac * (R - 6);
      return `<circle class="radar-dot" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5"
        fill="${nearbyEsc(it.color)}"><title>${nearbyEsc(it.name)} · ${nearbyEsc(nearbyFmt(it.dist, this._locale()))}</title></circle>`;
    }).join("");
    return `<svg viewBox="-90 -90 180 180" role="img">
      <circle class="ring" r="${R / 3}"></circle>
      <circle class="ring" r="${(R * 2) / 3}"></circle>
      <circle class="ring outer" r="${R}"></circle>
      ${dots}
      <circle class="radar-home" r="4.5"></circle>
    </svg>`;
  }

  _resultsHtml() {
    const items = this._items();
    const max = Math.max(1, Number(this._config.max) || 8);
    const shown = items.slice(0, max);
    const locale = this._locale();
    if (!shown.length) {
      return `<div class="empty">${nearbyEsc(this.t("empty", this._radiusLabel()))}</div>`;
    }
    return `<div class="rows">${shown.map((it, i) => {
      const av = it.kind === "person"
        ? (it.photo
          ? `<img class="avatar" src="${nearbyEsc(it.photo)}" alt="">`
          : `<span class="avatar" style="background:${nearbyEsc(it.color)}">${nearbyEsc(nearbyInitials(it.name))}</span>`)
        : `<span class="place-ic" style="background:${nearbyEsc(it.color)}"><ha-icon icon="${nearbyEsc(it.icon)}"></ha-icon></span>`;
      return `
        <div class="row" data-i="${i}" data-kind="${it.kind}"
          title="${nearbyEsc(it.kind === "person" ? this.t("openPeople") : this.t("openPlaces"))}">
          ${av}
          <div class="main">
            <div class="name">${nearbyEsc(it.name)}</div>
            <div class="sub">${nearbyEsc(it.sub)}</div>
          </div>
          <span class="dist">${nearbyEsc(nearbyFmt(it.dist, locale))}</span>
          <button class="route-btn" data-route="${nearbyEsc(it.gmaps ||
            `https://www.google.com/maps/dir/?api=1&destination=${it.lat},${it.lon}`)}"
            title="${nearbyEsc(this.t("route"))}"><ha-icon icon="mdi:navigation-variant-outline"></ha-icon></button>
        </div>`;
    }).join("")}</div>`;
  }

  _wireResults(root) {
    root.querySelectorAll(".row").forEach((r) =>
      r.addEventListener("click", () => {
        const path = r.dataset.kind === "person" ? "/people-assistant" : "/places-assistant";
        history.pushState(null, "", path);
        window.dispatchEvent(new CustomEvent("location-changed"));
      })
    );
    root.querySelectorAll(".route-btn").forEach((b) =>
      b.addEventListener("click", (e) => {
        e.stopPropagation();
        window.open(b.dataset.route, "_blank", "noopener");
      })
    );
  }

  /* Cheap partial update used while dragging the slider and when the
     centre person moves: swaps radar + list, leaves the slider alone. */
  _renderResults() {
    if (!this.shadowRoot) return;
    const radar = this.shadowRoot.getElementById("radar");
    const results = this.shadowRoot.getElementById("results");
    const val = this.shadowRoot.getElementById("radius-val");
    if (!results) return;
    if (val) val.textContent = this._radiusLabel();
    if (radar) radar.innerHTML = this._radarSvg(this._items().slice(0, 40));
    results.innerHTML = this._resultsHtml();
    this._wireResults(results);
  }

  _render() {
    if (!this.shadowRoot) return;
    const title = this._config.title || this.t("defaultTitle");
    const neither = this._peopleAvail === false && this._placesAvail === false;
    const centerOpts = this._centerOptions();
    if (!centerOpts.some((o) => o.value === this._center)) this._center = "home";

    let body;
    if (neither) {
      body = `<div class="empty">${nearbyEsc(this.t("notLoaded"))}</div>`;
    } else {
      const steps = this._radiusSteps();
      this._radiusKm(); // ensure _radiusIdx resolved
      const radar = this._config.show_radar !== false
        ? `<div class="radar-wrap" id="radar"></div>` : "";
      body = `
        ${radar}
        <div class="slider-row">
          <ha-icon icon="mdi:radar"></ha-icon>
          <input type="range" id="radius" min="0" max="${steps.length - 1}" step="1"
            value="${this._radiusIdx}" aria-label="radius">
          <span class="val" id="radius-val">${nearbyEsc(this._radiusLabel())}</span>
        </div>
        <div class="chips" id="chips">${this._chipRow()}</div>
        <div id="results"></div>`;
    }

    const selHtml = centerOpts.length > 1 && !neither
      ? `<select class="center-sel" id="center">${centerOpts.map((o) =>
          `<option value="${nearbyEsc(o.value)}" ${o.value === this._center ? "selected" : ""}>${nearbyEsc(o.label)}</option>`
        ).join("")}</select>`
      : "";

    this.shadowRoot.innerHTML = `
      <style>${NEARBY_CSS}</style>
      <ha-card>
        <div class="head"><ha-icon icon="mdi:map-marker-radius-outline"></ha-icon>
          <h2>${nearbyEsc(title)}</h2>${selHtml}</div>
        ${body}
      </ha-card>`;

    if (neither) return;

    const slider = this.shadowRoot.getElementById("radius");
    if (slider) {
      slider.addEventListener("input", () => {
        this._radiusIdx = Number(slider.value);
        this._renderResults();
      });
    }
    const sel = this.shadowRoot.getElementById("center");
    if (sel) {
      sel.addEventListener("change", () => {
        this._center = sel.value;
        const c = this._centerCoords();
        this._lastCenterKey = c ? `${c.lat},${c.lon}` : "";
        this._renderResults();
      });
    }
    const chips = this.shadowRoot.getElementById("chips");
    if (chips) {
      chips.addEventListener("click", (e) => {
        const chip = e.target.closest(".chip");
        if (!chip) return;
        if (chip.dataset.src) {
          this._sources[chip.dataset.src] = !this._sources[chip.dataset.src];
        } else if (chip.dataset.rel) {
          const r = chip.dataset.rel;
          this._relFilter.has(r) ? this._relFilter.delete(r) : this._relFilter.add(r);
        } else if (chip.dataset.type) {
          const tp = chip.dataset.type;
          this._typeFilter.has(tp) ? this._typeFilter.delete(tp) : this._typeFilter.add(tp);
        }
        this._render();
      });
    }
    this._renderResults();
  }

  getCardSize() {
    const rows = Math.min(Math.max(1, Number(this._config.max) || 8), this._items().length || 1);
    return (this._config.show_radar !== false ? 4 : 2) + rows;
  }
}

/* Visual config editor via ha-form. */
class NearbyAssistantCardEditor extends HTMLElement {
  setConfig(config) {
    this._config = { ...config };
    this._render();
  }
  set hass(hass) {
    this._hass = hass;
    if (this._form) this._form.hass = hass;
  }

  _schema() {
    const nl = this._hass && String(this._hass.language || "").startsWith("nl");
    return [
      { name: "title", selector: { text: {} }, label: nl ? "Titel" : "Title" },
      { name: "radius_km", selector: { number: { min: 0.25, max: 50, step: 0.25, mode: "box" } },
        label: nl ? "Standaard straal (km)" : "Default radius (km)" },
      { name: "max", selector: { number: { min: 1, max: 20, mode: "box" } },
        label: nl ? "Max. resultaten" : "Max results" },
      { name: "show_people", selector: { boolean: {} },
        label: nl ? "Mensen tonen" : "Show people" },
      { name: "show_places", selector: { boolean: {} },
        label: nl ? "Plekken tonen" : "Show places" },
      { name: "show_radar", selector: { boolean: {} },
        label: nl ? "Radar tonen" : "Show radar" },
    ];
  }

  _render() {
    if (!this._form) {
      this._form = document.createElement("ha-form");
      this._form.computeLabel = (s) => s.label || s.name;
      this._form.addEventListener("value-changed", (e) => {
        const next = { ...this._config, ...e.detail.value };
        for (const key of Object.keys(next)) {
          if (next[key] === "" || next[key] == null) delete next[key];
        }
        next.type = `custom:${NEARBY_TAG}`;
        this._config = next;
        this.dispatchEvent(new CustomEvent("config-changed", {
          detail: { config: next }, bubbles: true, composed: true,
        }));
      });
      this.appendChild(this._form);
    }
    if (this._hass) this._form.hass = this._hass;
    this._form.schema = this._schema();
    this._form.data = {
      radius_km: 5, max: 8, show_people: true, show_places: true, show_radar: true,
      ...this._config,
    };
  }
}

/* Both integrations ship this file; first copy to load wins. */
if (!customElements.get(NEARBY_TAG)) {
  customElements.define(NEARBY_TAG, NearbyAssistantCard);
  customElements.define(`${NEARBY_TAG}-editor`, NearbyAssistantCardEditor);
}

window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c.type === NEARBY_TAG)) {
  window.customCards.push({
    type: NEARBY_TAG,
    name: "Nearby Assistant: in de buurt",
    description: "Mensen & plekken in de buurt, met straal en filters (People/Places Assistant)",
    preview: true,
  });
}
