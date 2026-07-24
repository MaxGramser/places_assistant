/* Places Assistant — full-page panel: lists + map + inspector.
   Vanilla web component; Leaflet (vendored) renders the map with the same
   CARTO basemap style Home Assistant's own map uses. */

const URL_BASE = "/places_assistant_static";

/* ------------------------------------------------------------------ i18n */
/* Same rule as the backend: Dutch when HA (per-user) language is nl, else
   English. Every dynamic string is a function so pluralisation lives here. */

const STRINGS = {
  nl: {
    appTitle: "Plekken",
    searchPlaceholder: "Zoek naam, tag, adres…",
    loading: "Laden…",
    all: "Alle",
    viewList: "Lijst",
    viewMap: "Kaart",
    addPlaceAria: "Plek toevoegen",
    pickAria: "Kies voor mij",
    settings: "Huisgenoten & meldingen",
    importBtnTitle: "Importeer uit Google Takeout",
    selectModeTitle: "Selecteren",
    placesCount: (n) => (n === 1 ? "1 plek" : `${n} plekken`),
    todoCount: (n) => `${n} nog te doen`,
    emptyTitle: "Nog geen plekken",
    emptyBody: "Bewaar restaurants, bezienswaardigheden en dingen om te doen — thuis en op reis. Voeg je eerste plek toe met ＋ of plak een Google Maps-link.",
    noResults: "Niets gevonden met deze zoekopdracht en filters.",
    sortLabel: "Sorteer",
    sortName: "Naam",
    sortDistance: "Afstand",
    sortRating: "Beoordeling",
    sortNewest: "Nieuwste",
    fltTodo: "Nog te doen",
    fltMyTodo: "Ik nog niet",
    fltVisited: "Geweest",
    fltFav: "Must-see",
    manageLists: "Lijsten beheren",
    newList: "Nieuwe lijst",
    listNoMap: "niet op kaart",
    tripActive: "nu bezig! ✈️",
    tripDays: (n) => (n === 1 ? "nog 1 dag" : `nog ${n} dagen`),
    tripPast: "geweest",
    visitedByAll: "iedereen is geweest",
    beenHere: "Ik ben hier geweest",
    visits: "Bezoekjes",
    visitBy: (name) => `door ${name}`,
    noVisits: "Nog niemand geweest — wie het eerst komt… 😉",
    whoWasThere: "Wie waren erbij?",
    visitDate: "Datum (optioneel)",
    visitNote: "Notitie (optioneel)",
    visitNotePh: "bijv. beste taco's ooit…",
    ratingFor: (name) => `Sterren voor ${name}`,
    saveVisit: "Afvinken ✓",
    visitSaved: "Bezoek opgeslagen ✓",
    visitRemoved: "Bezoek verwijderd",
    addTitle: "Plek toevoegen",
    editTitle: "Plek bewerken",
    pasteGmaps: "Google Maps-link plakken",
    pasteGmapsPh: "https://maps.app.goo.gl/…",
    fetchLink: "Ophalen",
    fetching: "Ophalen…",
    linkOk: "Gevonden ✓",
    linkFail: (m) => `Link lezen mislukt: ${m}`,
    linkNothing: "Geen plek in deze link gevonden — vul naam en adres zelf in.",
    fName: "Naam",
    fType: "Type",
    fLists: "Lijsten",
    fTags: "Tags",
    tagsPh: "typ en druk op Enter — bijv. mexicaans",
    fAddress: "Adres of plaatsnaam",
    findAddress: "Zoek locatie",
    searching: "Zoeken…",
    geoPick: "Kies de juiste locatie:",
    geoFound: "Locatie gevonden ✓",
    geoWillAuto: "Locatie wordt automatisch opgezocht bij opslaan (als er een adres is).",
    geoFailed: (m) => `Opzoeken mislukt: ${m}`,
    geoNone: "nog geen locatie",
    geoAuto: "locatie automatisch gevonden",
    geoManual: "locatie handmatig gekozen",
    geoGmaps: "locatie uit Google Maps-link",
    fWebsite: "Website",
    fPhone: "Telefoon",
    fPhoto: "Foto-URL",
    fPrice: "Prijsklasse",
    fFav: "Must-see ⭐",
    fNotes: "Notities",
    fShowOnMap: "Toon op de Home Assistant-kaart",
    fExtra: "Extra",
    save: "Opslaan",
    cancel: "Annuleren",
    close: "Sluiten",
    edit: "Bewerken",
    remove: "Verwijderen",
    reallyRemove: "Zeker? Ja, verwijder",
    nameRequired: "Een naam is verplicht.",
    saved: "Opgeslagen ✓",
    removedToast: (name) => `${name} verwijderd`,
    website: "Website",
    callBtn: "Bellen",
    copyAddress: "Adres kopiëren",
    copied: "Gekopieerd ✓",
    openGmaps: "Google Maps",
    addedBy: (name) => `Toegevoegd door ${name}`,
    notes: "Notities",
    onHaMap: "Zichtbaar op de HA-kaart",
    priceUnknown: "geen prijsklasse",
    listsManagerTitle: "Lijsten",
    listName: "Naam",
    listIcon: "Icoon",
    listColor: "Kleur",
    listTrip: "Trip-datums (optioneel)",
    tripStart: "Start",
    tripEnd: "Einde",
    listOnMap: "Toon deze lijst op de HA-kaart",
    listSource: "Kaartlaag voor map-cards:",
    listPlaces: (n) => (n === 1 ? "1 plek" : `${n} plekken`),
    deleteList: "Lijst verwijderen",
    reallyDeleteList: "Zeker? Plekken blijven bestaan",
    listSaved: "Lijst opgeslagen ✓",
    listRemoved: "Lijst verwijderd",
    noLists: "Nog geen lijsten. Maak er één — bijv. 'Rome 2026' of 'Restaurants'.",
    importTitle: "Google Takeout importeren",
    importIntro: "Exporteer je opgeslagen plekken via takeout.google.com (Saved / Opgeslagen). Upload hier de CSV- of GeoJSON-bestanden.",
    importFound: (n) => (n === 1 ? "1 plek gevonden" : `${n} plekken gevonden`),
    importExists: "bestaat al",
    importNoCoords: "locatie wordt opgezocht",
    importToLists: "Toevoegen aan lijst(en)",
    importType: "Type voor deze import",
    importGo: (n) => `Importeer (${n})`,
    importedToast: (n, g) => `${n} ${n === 1 ? "plek" : "plekken"} geïmporteerd ✓${g ? ` (${g} worden op de kaart gezet…)` : ""}`,
    importNone: "Geen plekken gevonden in dit bestand.",
    settingsIntro: "Koppel per huisgenoot de push-service. 'In de buurt' stuurt een melding als iemand dicht bij een nog-niet-bezochte plek is.",
    noPush: "— geen push —",
    proximityCol: "In de buurt",
    settingsSaved: "Huisgenoten opgeslagen ✓",
    openHaOptions: "Meer instellingen (radius, herhaling) →",
    noHousehold: "Geen person-entiteiten gevonden in Home Assistant.",
    mapLayersTitle: "Kaartlagen op de HA-kaart",
    mapLayersIntro: "Elke lijst is een eigen laag. Voeg ze toe aan een map-card met:",
    fitMap: "Alles in beeld",
    pickTitle: "Kies voor mij 🎲",
    pickNone: "Geen plekken binnen de huidige filters.",
    pickResult: "Het wordt…",
    pickAgain: "Opnieuw",
    pickOpen: "Bekijk",
    selectedCount: (n) => `${n} geselecteerd`,
    selAllTitle: "Alles selecteren (gefilterd)",
    bulkAddList: "Naar lijst…",
    bulkDelete: "Verwijder",
    bulkReallyDelete: (n) => `Zeker? Verwijder ${n}`,
    bulkMapOnTitle: "Toon selectie op HA-kaart",
    bulkMapOffTitle: "Haal selectie van HA-kaart",
    bulkDone: (n) => `${n} aangepast ✓`,
    bulkRemoved: (n) => `${n} verwijderd ✓`,
    errGeneric: (m) => `Er ging iets mis: ${m}`,
    distKm: (v) => `${v} km`,
    distM: (v) => `${v} m`,
    moreTags: (n) => `+${n}`,
    today: "vandaag",
  },
  en: {
    appTitle: "Places",
    searchPlaceholder: "Search name, tag, address…",
    loading: "Loading…",
    all: "All",
    viewList: "List",
    viewMap: "Map",
    addPlaceAria: "Add place",
    pickAria: "Pick for me",
    settings: "Household & notifications",
    importBtnTitle: "Import from Google Takeout",
    selectModeTitle: "Select",
    placesCount: (n) => (n === 1 ? "1 place" : `${n} places`),
    todoCount: (n) => `${n} still to do`,
    emptyTitle: "No places yet",
    emptyBody: "Save restaurants, sights and things to do — at home and abroad. Add your first place with ＋ or paste a Google Maps link.",
    noResults: "Nothing matches this search and filters.",
    sortLabel: "Sort",
    sortName: "Name",
    sortDistance: "Distance",
    sortRating: "Rating",
    sortNewest: "Newest",
    fltTodo: "To do",
    fltMyTodo: "Not me yet",
    fltVisited: "Visited",
    fltFav: "Must-see",
    manageLists: "Manage lists",
    newList: "New list",
    listNoMap: "not on map",
    tripActive: "happening now! ✈️",
    tripDays: (n) => (n === 1 ? "1 day to go" : `${n} days to go`),
    tripPast: "past",
    visitedByAll: "everyone has been",
    beenHere: "I've been here",
    visits: "Visits",
    visitBy: (name) => `by ${name}`,
    noVisits: "Nobody has been yet — first one wins… 😉",
    whoWasThere: "Who was there?",
    visitDate: "Date (optional)",
    visitNote: "Note (optional)",
    visitNotePh: "e.g. best tacos ever…",
    ratingFor: (name) => `Stars for ${name}`,
    saveVisit: "Check off ✓",
    visitSaved: "Visit saved ✓",
    visitRemoved: "Visit removed",
    addTitle: "Add place",
    editTitle: "Edit place",
    pasteGmaps: "Paste Google Maps link",
    pasteGmapsPh: "https://maps.app.goo.gl/…",
    fetchLink: "Fetch",
    fetching: "Fetching…",
    linkOk: "Found ✓",
    linkFail: (m) => `Reading the link failed: ${m}`,
    linkNothing: "No place found in this link — fill in name and address yourself.",
    fName: "Name",
    fType: "Type",
    fLists: "Lists",
    fTags: "Tags",
    tagsPh: "type and press Enter — e.g. mexican",
    fAddress: "Address or place name",
    findAddress: "Find location",
    searching: "Searching…",
    geoPick: "Pick the right location:",
    geoFound: "Location found ✓",
    geoWillAuto: "The location is looked up automatically on save (when an address is set).",
    geoFailed: (m) => `Lookup failed: ${m}`,
    geoNone: "no location yet",
    geoAuto: "location found automatically",
    geoManual: "location picked manually",
    geoGmaps: "location from Google Maps link",
    fWebsite: "Website",
    fPhone: "Phone",
    fPhoto: "Photo URL",
    fPrice: "Price level",
    fFav: "Must-see ⭐",
    fNotes: "Notes",
    fShowOnMap: "Show on the Home Assistant map",
    fExtra: "Extra",
    save: "Save",
    cancel: "Cancel",
    close: "Close",
    edit: "Edit",
    remove: "Remove",
    reallyRemove: "Sure? Yes, remove",
    nameRequired: "A name is required.",
    saved: "Saved ✓",
    removedToast: (name) => `${name} removed`,
    website: "Website",
    callBtn: "Call",
    copyAddress: "Copy address",
    copied: "Copied ✓",
    openGmaps: "Google Maps",
    addedBy: (name) => `Added by ${name}`,
    notes: "Notes",
    onHaMap: "Visible on the HA map",
    priceUnknown: "no price level",
    listsManagerTitle: "Lists",
    listName: "Name",
    listIcon: "Icon",
    listColor: "Color",
    listTrip: "Trip dates (optional)",
    tripStart: "Start",
    tripEnd: "End",
    listOnMap: "Show this list on the HA map",
    listSource: "Map layer for map cards:",
    listPlaces: (n) => (n === 1 ? "1 place" : `${n} places`),
    deleteList: "Delete list",
    reallyDeleteList: "Sure? Places are kept",
    listSaved: "List saved ✓",
    listRemoved: "List removed",
    noLists: "No lists yet. Create one — e.g. 'Rome 2026' or 'Restaurants'.",
    importTitle: "Import Google Takeout",
    importIntro: "Export your saved places via takeout.google.com (Saved). Upload the CSV or GeoJSON files here.",
    importFound: (n) => (n === 1 ? "1 place found" : `${n} places found`),
    importExists: "already exists",
    importNoCoords: "location will be looked up",
    importToLists: "Add to list(s)",
    importType: "Type for this import",
    importGo: (n) => `Import (${n})`,
    importedToast: (n, g) => `${n} ${n === 1 ? "place" : "places"} imported ✓${g ? ` (${g} being placed on the map…)` : ""}`,
    importNone: "No places found in this file.",
    settingsIntro: "Link each household member to their push service. 'Nearby' notifies when someone is close to an unvisited place.",
    noPush: "— no push —",
    proximityCol: "Nearby",
    settingsSaved: "Household saved ✓",
    openHaOptions: "More settings (radius, repeat) →",
    noHousehold: "No person entities found in Home Assistant.",
    mapLayersTitle: "Map layers on the HA map",
    mapLayersIntro: "Every list is its own layer. Add them to a map card with:",
    fitMap: "Fit everything",
    pickTitle: "Pick for me 🎲",
    pickNone: "No places match the current filters.",
    pickResult: "It's going to be…",
    pickAgain: "Again",
    pickOpen: "View",
    selectedCount: (n) => `${n} selected`,
    selAllTitle: "Select all (filtered)",
    bulkAddList: "To list…",
    bulkDelete: "Delete",
    bulkReallyDelete: (n) => `Sure? Delete ${n}`,
    bulkMapOnTitle: "Show selection on the HA map",
    bulkMapOffTitle: "Remove selection from the HA map",
    bulkDone: (n) => `${n} updated ✓`,
    bulkRemoved: (n) => `${n} removed ✓`,
    errGeneric: (m) => `Something went wrong: ${m}`,
    distKm: (v) => `${v} km`,
    distM: (v) => `${v} m`,
    moreTags: (n) => `+${n}`,
    today: "today",
  },
};

const TYPE_LABELS = {
  nl: {
    restaurant: "Restaurant", cafe_bar: "Café / bar", sight: "Bezienswaardigheid",
    activity: "Activiteit", nature: "Natuur", shop: "Winkel", hotel: "Overnachting", other: "Overig",
  },
  en: {
    restaurant: "Restaurant", cafe_bar: "Café / bar", sight: "Sight",
    activity: "Activity", nature: "Nature", shop: "Shop", hotel: "Stay", other: "Other",
  },
};

const MONTHS = {
  nl: ["jan", "feb", "mrt", "apr", "mei", "jun", "jul", "aug", "sep", "okt", "nov", "dec"],
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
};

const LIST_ICONS = [
  "mdi:map-marker-multiple", "mdi:airplane", "mdi:beach", "mdi:city-variant-outline",
  "mdi:silverware-fork-knife", "mdi:glass-cocktail", "mdi:hiking", "mdi:castle",
  "mdi:heart", "mdi:star", "mdi:palm-tree", "mdi:home-city-outline",
];
const LIST_COLORS = [
  "#6366f1", "#f97316", "#22c55e", "#ec4899", "#eab308",
  "#06b6d4", "#8b5cf6", "#ef4444", "#14b8a6", "#f59e0b",
];

function esc(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function hueOf(name) {
  let hash = 0;
  for (const ch of String(name || "?")) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return hash % 360;
}

function initialsOf(name) {
  const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
  return (parts.length ? parts.map((w) => w[0]).slice(0, 2).join("") : "?").toUpperCase();
}

function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371, rad = Math.PI / 180;
  const dLat = (lat2 - lat1) * rad, dLon = (lon2 - lon1) * rad;
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

function fmtDate(iso, lang) {
  if (!iso) return "";
  const [y, m, d] = String(iso).slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return "";
  const now = new Date();
  const yearPart = y !== now.getFullYear() ? ` ${y}` : "";
  return `${d} ${MONTHS[lang][m - 1]}${yearPart}`;
}

/* Leaflet loads once, shared between panel instances. */
let leafletLoader = null;
function loadLeaflet() {
  if (window.L) return Promise.resolve();
  if (!leafletLoader) {
    leafletLoader = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = `${URL_BASE}/leaflet.js`;
      s.onload = () => resolve();
      s.onerror = () => { leafletLoader = null; reject(new Error("leaflet load failed")); };
      document.head.appendChild(s);
    });
  }
  return leafletLoader;
}

/* Nunito (vendored) — same face the other assistants use. Injected in the
   document head because @font-face does not work inside shadow DOM. */
function ensureFonts() {
  if (document.getElementById("pl-doc-fonts")) return;
  const style = document.createElement("style");
  style.id = "pl-doc-fonts";
  style.textContent = `
    @font-face{font-family:"Nunito";font-style:normal;font-weight:400;font-display:swap;
      src:url("${URL_BASE}/fonts/nunito-400.woff2") format("woff2");}
    @font-face{font-family:"Nunito";font-style:normal;font-weight:800;font-display:swap;
      src:url("${URL_BASE}/fonts/nunito-800.woff2") format("woff2");}
  `;
  document.head.appendChild(style);
}

const STYLES = `
:host{display:block;height:100%;
  --pl-accent:var(--primary-color,#03a9f4);
  --pl-grad:linear-gradient(135deg,#0ea5e9,#6366f1);
  --pl-bg:var(--primary-background-color,#f4f5f7);
  --pl-card:var(--card-background-color,#fff);
  --pl-text:var(--primary-text-color,#1c1c1e);
  --pl-muted:var(--secondary-text-color,#70757a);
  --pl-line:color-mix(in srgb,var(--divider-color,rgba(0,0,0,.12)) 82%,transparent);
  --pl-gl:max(16px,env(safe-area-inset-left));
  --pl-gr:max(16px,env(safe-area-inset-right));
  --pl-radius:16px;
  font-family:"Nunito",var(--paper-font-body1_-_font-family,Roboto,system-ui,sans-serif);}
*{box-sizing:border-box;margin:0;padding:0;}
button{font:inherit;color:inherit;background:none;border:none;cursor:pointer;-webkit-tap-highlight-color:transparent;}
input,select,textarea{font:inherit;color:var(--pl-text);font-size:16px;}
.wrap{height:100vh;height:100dvh;display:flex;flex-direction:column;background:var(--pl-bg);color:var(--pl-text);}
@media(prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important;}}

/* ------------------------------------------------------------ header */
/* One compact row at HA's own --header-height (same pattern as Label
   Assistant): brand · search · actions. Filter chips scroll below. */
.topbar{flex:none;z-index:600;padding-top:env(safe-area-inset-top);
  background:color-mix(in srgb,var(--pl-card) 78%,transparent);
  -webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px);
  border-bottom:1px solid var(--pl-line);}
.top{display:flex;align-items:center;gap:4px;min-height:var(--header-height,56px);
  padding:0 var(--pl-gr) 0 max(8px,env(safe-area-inset-left));}
.menu-slot{flex:none;display:flex;align-items:center;}
.menu-slot ha-menu-button{--mdc-icon-button-size:44px;color:var(--pl-text);}
.brand{display:flex;align-items:center;gap:9px;min-width:0;}
.brand-badge{width:30px;height:30px;border-radius:9px;background:var(--pl-grad);display:flex;
  align-items:center;justify-content:center;color:#fff;flex:none;box-shadow:0 3px 10px color-mix(in srgb,#6366f1 40%,transparent);}
.brand-badge ha-icon{--mdc-icon-size:19px;}
.brand h1{font-size:17px;font-weight:800;white-space:nowrap;letter-spacing:.2px;}
.bcount{color:var(--pl-muted);font-size:13px;font-weight:700;white-space:nowrap;}
.spacer{flex:1;}
.search{display:flex;align-items:center;gap:8px;background:color-mix(in srgb,var(--pl-card) 55%,var(--pl-bg));
  border:1px solid var(--pl-line);border-radius:999px;padding:0 14px;height:38px;
  flex:0 1 320px;min-width:150px;margin:0 4px;}
.search input{flex:1;min-width:0;border:none;outline:none;background:none;font-size:15px;}
.search:focus-within{border-color:color-mix(in srgb,var(--pl-accent) 55%,transparent);}
.top-actions{display:flex;align-items:center;flex:none;}
.icon-btn{width:44px;height:44px;border-radius:13px;display:flex;align-items:center;justify-content:center;color:var(--pl-text);}
.icon-btn ha-icon{--mdc-icon-size:22px;}
.icon-btn:hover{background:color-mix(in srgb,var(--pl-text) 8%,transparent);}
#btn-search{display:none;}
.seg{display:none;background:color-mix(in srgb,var(--pl-card) 55%,var(--pl-bg));border:1px solid var(--pl-line);
  border-radius:999px;padding:3px;gap:2px;flex:none;}
.seg button{padding:5px 12px;border-radius:999px;font-size:13px;font-weight:700;color:var(--pl-muted);}
.seg button.active{background:var(--pl-card);color:var(--pl-text);box-shadow:0 1px 5px rgba(0,0,0,.16);}

/* One scrollable filter row (like the People Assistant topbar); it bleeds
   edge-to-edge but keeps the shared gutter inside. */
.filterbar{display:flex;gap:6px;overflow-x:auto;padding:8px var(--pl-gr) 8px var(--pl-gl);
  scrollbar-width:none;align-items:center;}
.filterbar::-webkit-scrollbar{display:none;}
.chips{display:flex;gap:6px;flex:none;align-items:center;}
.chips:empty{display:none;}
.fsep{flex:none;width:1px;height:22px;background:var(--pl-line);margin:0 2px;}
.chip{flex:none;display:inline-flex;align-items:center;gap:6px;padding:7px 12px;border-radius:999px;
  border:1px solid var(--pl-line);background:color-mix(in srgb,var(--pl-card) 55%,var(--pl-bg));
  font-size:13.5px;font-weight:700;color:var(--pl-muted);min-height:34px;}
.chip.active{background:var(--pl-accent);border-color:var(--pl-accent);color:#fff;}
.chip.active .chip-n{color:#fff;}
.chip-n{opacity:.7;font-weight:600;}
.chip ha-icon{--mdc-icon-size:15px;}
.chip .ldot{width:9px;height:9px;border-radius:50%;flex:none;}
.chip.listchip.active{background:var(--lc,#6366f1);border-color:var(--lc,#6366f1);color:#fff;}
.chip.tagchip{font-weight:600;}
.chip.tagchip.active{background:color-mix(in srgb,var(--pl-accent) 88%,#000);border-color:transparent;}
.chip-sep{flex:none;width:1px;height:22px;background:var(--pl-line);margin:0 3px;}
.sortsel{flex:none;margin-left:auto;border:1px solid var(--pl-line);
  background:color-mix(in srgb,var(--pl-card) 55%,var(--pl-bg));
  color:var(--pl-muted);border-radius:999px;padding:6px 10px;font-size:13px;outline:none;font-weight:700;}

/* ------------------------------------------------------------ layout */
.body{flex:1;display:grid;grid-template-columns:minmax(360px,440px) 1fr;min-height:0;}
.pane-list{overflow-y:auto;border-right:1px solid var(--pl-line);background:var(--pl-card);
  padding-bottom:calc(120px + env(safe-area-inset-bottom));overscroll-behavior:contain;}
.pane-map{position:relative;min-width:0;}
/* z-index:0 gives the map its own stacking context, so Leaflet's controls
   (zoom, attribution — internally z-index 1000) can never rise above the
   inspector, topbar or FABs. */
#map{position:absolute;inset:0;background:var(--pl-bg);z-index:0;}
.map-fab{position:absolute;right:12px;top:12px;z-index:500;width:44px;height:44px;border-radius:13px;
  background:var(--pl-card);box-shadow:0 2px 12px rgba(0,0,0,.22);display:flex;align-items:center;justify-content:center;}
.map-fab ha-icon{--mdc-icon-size:22px;}

/* ------------------------------------------------------------ trip strip */
.tripstrip{margin:12px var(--pl-gr) 4px var(--pl-gl);border-radius:var(--pl-radius);padding:12px 14px;
  background:linear-gradient(135deg,color-mix(in srgb,#0ea5e9 14%,var(--pl-card)),color-mix(in srgb,#6366f1 16%,var(--pl-card)));
  border:1px solid color-mix(in srgb,#6366f1 30%,transparent);display:flex;align-items:center;gap:11px;cursor:pointer;}
.tripstrip ha-icon{--mdc-icon-size:22px;color:#6366f1;flex:none;}
.trip-main{flex:1;min-width:0;}
.trip-name{font-weight:800;font-size:14.5px;}
.trip-sub{font-size:12.5px;color:var(--pl-muted);font-weight:600;}
.trip-count{font-size:12px;color:var(--pl-muted);font-weight:700;flex:none;}

/* ------------------------------------------------------------ list rows */
.rowhead{padding:14px var(--pl-gr) 6px var(--pl-gl);font-size:12px;font-weight:800;letter-spacing:.6px;
  text-transform:uppercase;color:var(--pl-muted);display:flex;align-items:center;gap:6px;}
.row{display:flex;align-items:center;gap:12px;padding:11px var(--pl-gr) 11px var(--pl-gl);
  border-bottom:1px solid var(--pl-line);cursor:pointer;min-height:64px;}
.row:hover{background:color-mix(in srgb,var(--pl-accent) 6%,transparent);}
.row.sel{background:color-mix(in srgb,var(--pl-accent) 11%,transparent);box-shadow:inset 3px 0 0 var(--pl-accent);}
.row.checked{background:color-mix(in srgb,var(--pl-accent) 10%,transparent);}
.rowcheck{flex:none;display:flex;align-items:center;color:var(--pl-accent);}
.rowcheck ha-icon{--mdc-icon-size:22px;}
.thumb{width:46px;height:46px;border-radius:14px;flex:none;display:flex;align-items:center;justify-content:center;
  color:#fff;overflow:hidden;position:relative;box-shadow:0 2px 8px rgba(0,0,0,.14);}
.thumb img{width:100%;height:100%;object-fit:cover;}
.thumb ha-icon{--mdc-icon-size:23px;}
.thumb .vcheck{position:absolute;right:-3px;bottom:-3px;width:18px;height:18px;border-radius:50%;
  background:#22c55e;border:2px solid var(--pl-card);display:flex;align-items:center;justify-content:center;color:#fff;}
.thumb .vcheck ha-icon{--mdc-icon-size:11px;}
.row-main{flex:1;min-width:0;}
.row-name{font-weight:800;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:flex;align-items:center;gap:5px;}
.row-name .fav{color:#eab308;--mdc-icon-size:15px;flex:none;}
.row-sub{font-size:12.5px;color:var(--pl-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px;
  display:flex;align-items:center;gap:5px;font-weight:600;}
.row-sub .tdot{width:7px;height:7px;border-radius:50%;flex:none;}
.row-sub .rt{display:inline-flex;align-items:center;gap:2px;color:#eab308;}
.row-sub .rt ha-icon{--mdc-icon-size:12px;}
.row-side{flex:none;text-align:right;display:flex;flex-direction:column;align-items:flex-end;gap:4px;}
.row-dist{font-size:11.5px;color:var(--pl-muted);font-weight:700;}
.avstack{display:flex;flex-direction:row-reverse;}
.avstack .avatar{width:22px;height:22px;font-size:9px;border:2px solid var(--pl-card);margin-left:-7px;}
.avatar{border-radius:50%;object-fit:cover;flex:none;display:flex;align-items:center;justify-content:center;
  color:#fff;font-weight:800;overflow:hidden;}
.empty{padding:48px 24px;text-align:center;color:var(--pl-muted);}
.empty .big{margin-bottom:12px;color:color-mix(in srgb,var(--pl-accent) 60%,var(--pl-muted));}
.empty h3{color:var(--pl-text);margin-bottom:6px;font-weight:800;}
.empty p{font-size:14px;line-height:1.5;max-width:420px;margin:0 auto;}
.loading{padding:40px;text-align:center;color:var(--pl-muted);}

/* ------------------------------------------------------------ markers */
.pl-pin{background:none;border:none;}
.pl-pin .dot{width:36px;height:36px;border-radius:50% 50% 50% 4px;transform:rotate(0deg);
  border:3px solid var(--pl-card);box-shadow:0 3px 10px rgba(0,0,0,.3);display:flex;align-items:center;
  justify-content:center;color:#fff;overflow:hidden;background:#888;}
.pl-pin .dot ha-icon{--mdc-icon-size:18px;}
.pl-pin .dot img{width:100%;height:100%;object-fit:cover;}
.pl-pin.visited .dot{opacity:.62;}
.pl-pin .vbadge{position:absolute;right:-4px;top:-4px;width:16px;height:16px;border-radius:50%;
  background:#22c55e;border:2px solid var(--pl-card);display:flex;align-items:center;justify-content:center;color:#fff;}
.pl-pin .vbadge ha-icon{--mdc-icon-size:10px;}
.pl-pin.sel .dot{border-color:var(--pl-accent);transform:scale(1.2);}
.pl-pin-home{background:none;border:none;}
.home-badge{width:34px;height:34px;border-radius:50%;background:var(--pl-card);
  box-shadow:0 2px 8px rgba(0,0,0,.3);display:flex;align-items:center;justify-content:center;color:var(--pl-accent);}
.home-badge ha-icon{--mdc-icon-size:20px;}

/* ------------------------------------------------------------ inspector */
.inspector{position:absolute;top:12px;right:12px;bottom:12px;width:min(420px,calc(100% - 24px));
  background:var(--pl-card);border-radius:20px;box-shadow:0 10px 44px rgba(0,0,0,.32);z-index:520;
  display:flex;flex-direction:column;overflow:hidden;}
.inspector.hidden{display:none;}
.ins-scroll{flex:1;overflow-y:auto;overscroll-behavior:contain;padding:0 18px calc(18px + env(safe-area-inset-bottom));}
.ins-close{position:absolute;top:10px;right:10px;width:38px;height:38px;border-radius:50%;
  background:color-mix(in srgb,var(--pl-card) 80%,transparent);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);
  z-index:3;display:flex;align-items:center;justify-content:center;box-shadow:0 1px 6px rgba(0,0,0,.2);}
.ins-close ha-icon,.m-close ha-icon{--mdc-icon-size:18px;}
.ins-cover{height:150px;margin:0 -18px 14px;position:relative;background:var(--pl-grad);}
.ins-cover img{width:100%;height:100%;object-fit:cover;display:block;}
.ins-cover .cover-icon{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#fff;opacity:.9;}
.ins-cover .cover-icon ha-icon{--mdc-icon-size:52px;}
.ins-head{display:flex;gap:12px;align-items:flex-start;margin-bottom:10px;padding-right:8px;}
.ins-name{font-size:21px;font-weight:800;line-height:1.2;flex:1;min-width:0;overflow-wrap:anywhere;}
.favbtn{flex:none;width:40px;height:40px;border-radius:12px;display:flex;align-items:center;justify-content:center;color:var(--pl-muted);}
.favbtn.on{color:#eab308;}
.favbtn ha-icon{--mdc-icon-size:24px;}
.ins-meta{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px;}
.tag{display:inline-flex;align-items:center;gap:5px;background:color-mix(in srgb,var(--pl-card) 55%,var(--pl-bg));
  border:1px solid var(--pl-line);border-radius:999px;padding:4px 10px;font-size:12.5px;font-weight:700;color:var(--pl-muted);}
.tag ha-icon{--mdc-icon-size:14px;}
.tag.typetag{color:#fff;border-color:transparent;}
.tag.listtag{color:#fff;border-color:transparent;}
.tag.rating{color:#b48a00;border-color:color-mix(in srgb,#eab308 45%,transparent);background:color-mix(in srgb,#eab308 12%,transparent);}
.ins-sec{border-top:1px solid var(--pl-line);padding:13px 0;}
.ins-sec h4{font-size:12px;font-weight:800;letter-spacing:.5px;text-transform:uppercase;color:var(--pl-muted);
  margin-bottom:9px;display:flex;align-items:center;gap:6px;}
.ins-sec h4 ha-icon{--mdc-icon-size:15px;}
.ins-actions{display:flex;gap:8px;margin-top:8px;flex-wrap:wrap;}
.act{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--pl-line);border-radius:13px;
  padding:9px 13px;font-size:13.5px;font-weight:700;background:color-mix(in srgb,var(--pl-card) 55%,var(--pl-bg));
  text-decoration:none;color:var(--pl-text);min-height:40px;}
.act.primary{background:var(--pl-grad);border-color:transparent;color:#fff;box-shadow:0 3px 12px color-mix(in srgb,#6366f1 35%,transparent);}
.act ha-icon{--mdc-icon-size:17px;}
.ins-text{font-size:14px;line-height:1.55;white-space:pre-wrap;overflow-wrap:anywhere;}
.been-btn{width:100%;border-radius:14px;padding:13px;font-weight:800;font-size:14.5px;margin-top:4px;
  background:color-mix(in srgb,#22c55e 14%,transparent);border:1px solid color-mix(in srgb,#22c55e 45%,transparent);color:#15803d;}
.been-btn ha-icon{--mdc-icon-size:18px;vertical-align:-4px;}
.visit{display:flex;align-items:center;gap:10px;padding:7px 0;font-size:13.5px;}
.visit .avatar{width:30px;height:30px;font-size:11px;}
.visit-main{flex:1;min-width:0;}
.visit-top{display:flex;align-items:center;gap:6px;font-weight:700;}
.visit-stars{display:inline-flex;color:#eab308;}
.visit-stars ha-icon{--mdc-icon-size:13px;}
.visit-sub{font-size:12px;color:var(--pl-muted);overflow:hidden;text-overflow:ellipsis;}
.visit .x{width:32px;height:32px;border-radius:9px;color:var(--pl-muted);flex:none;display:flex;align-items:center;justify-content:center;}
.visit .x:hover{background:color-mix(in srgb,var(--pl-text) 8%,transparent);}
.visit .x ha-icon{--mdc-icon-size:15px;}
.toggle-row{display:flex;align-items:center;gap:10px;font-size:14px;padding:4px 0;font-weight:600;}
.toggle-row input{width:20px;height:20px;accent-color:var(--pl-accent);}
.toggle-row ha-icon{--mdc-icon-size:18px;color:var(--pl-muted);}
.ins-foot{display:flex;gap:8px;padding:12px 18px calc(12px + env(safe-area-inset-bottom));
  border-top:1px solid var(--pl-line);background:var(--pl-card);}
.btn{flex:1;border-radius:14px;padding:12px;font-weight:800;font-size:14.5px;text-align:center;
  background:color-mix(in srgb,var(--pl-card) 55%,var(--pl-bg));border:1px solid var(--pl-line);min-height:46px;color:var(--pl-text);}
.btn.primary{background:var(--pl-grad);border-color:transparent;color:#fff;box-shadow:0 3px 14px color-mix(in srgb,#6366f1 35%,transparent);}
.btn ha-icon{--mdc-icon-size:17px;vertical-align:-4px;}
.btn.danger{color:#e53935;}
.btn.danger.armed{background:#e53935;border-color:#e53935;color:#fff;}
.btn:disabled{opacity:.55;cursor:default;}
.muted{color:var(--pl-muted);}
.small{font-size:12.5px;}

/* Leaflet's bottom-right controls must clear the FABs. */
.pane-map .leaflet-bottom.leaflet-right{bottom:calc(66px + env(safe-area-inset-bottom));}
/* The inspector carries its own actions; FABs on top of its footer are
   just clutter (and overlapped the buttons) — hide them while open. */
:host([data-inspector]) .fab,:host([data-inspector]) .fab2{display:none;}

/* ------------------------------------------------------------ FABs */
.fab{position:fixed;right:calc(18px + env(safe-area-inset-right));
  bottom:calc(18px + env(safe-area-inset-bottom));width:58px;height:58px;border-radius:19px;
  background:var(--pl-grad);color:#fff;box-shadow:0 6px 22px color-mix(in srgb,#6366f1 45%,transparent);
  z-index:640;display:flex;align-items:center;justify-content:center;}
.fab ha-icon{--mdc-icon-size:30px;}
.fab.hidden,.fab2.hidden{display:none;}
.fab2{position:fixed;right:calc(24px + env(safe-area-inset-right));
  bottom:calc(88px + env(safe-area-inset-bottom));width:46px;height:46px;border-radius:15px;
  background:var(--pl-card);color:var(--pl-text);box-shadow:0 4px 16px rgba(0,0,0,.25);z-index:640;
  display:flex;align-items:center;justify-content:center;border:1px solid var(--pl-line);}
.fab2 ha-icon{--mdc-icon-size:24px;}

/* ------------------------------------------------------------ selbar */
.selbar{position:fixed;left:50%;transform:translateX(-50%);
  bottom:calc(14px + env(safe-area-inset-bottom));z-index:650;display:flex;align-items:center;gap:6px;
  background:color-mix(in srgb,var(--pl-card) 88%,transparent);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);
  border:1px solid var(--pl-line);border-radius:18px;padding:8px 12px;
  box-shadow:0 8px 28px rgba(0,0,0,.3);max-width:calc(100vw - 20px);flex-wrap:wrap;justify-content:center;}
.selbar.hidden{display:none;}
.selcount{font-weight:800;font-size:13.5px;padding:0 4px;white-space:nowrap;}
.selbtn{display:inline-flex;align-items:center;gap:5px;border:1px solid var(--pl-line);border-radius:11px;
  padding:8px;background:color-mix(in srgb,var(--pl-card) 55%,var(--pl-bg));font-size:13px;font-weight:700;min-height:38px;}
.selbtn ha-icon{--mdc-icon-size:19px;}
.selbtn.danger{color:#e53935;}
.selbtn.danger.armed{background:#e53935;border-color:#e53935;color:#fff;}
.selsel{border:1px solid var(--pl-line);border-radius:11px;padding:7px;background:color-mix(in srgb,var(--pl-card) 55%,var(--pl-bg));
  font-size:13px;outline:none;max-width:140px;font-weight:700;}

/* ------------------------------------------------------------ modals */
.overlay{position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:700;display:flex;
  align-items:flex-end;justify-content:center;}
@media(min-width:701px){.overlay{align-items:center;}}
.modal{background:var(--pl-card);color:var(--pl-text);width:100%;max-width:580px;
  max-height:calc(100dvh - 40px);border-radius:22px 22px 0 0;display:flex;flex-direction:column;
  overscroll-behavior:contain;position:relative;}
.modal::before{content:"";position:absolute;top:8px;left:50%;transform:translateX(-50%);
  width:40px;height:4px;border-radius:2px;background:var(--pl-line);}
@media(min-width:701px){.modal{border-radius:22px;}.modal::before{display:none;}}
.m-head{display:flex;align-items:center;padding:20px 18px 8px;flex:none;}
.m-head h2{font-size:17.5px;font-weight:800;flex:1;}
.m-close{width:38px;height:38px;border-radius:50%;background:color-mix(in srgb,var(--pl-card) 55%,var(--pl-bg));}
.m-body{overflow-y:auto;padding:6px 18px 14px;overscroll-behavior:contain;}
.m-foot{display:flex;gap:8px;padding:12px 18px calc(14px + env(safe-area-inset-bottom));
  border-top:1px solid var(--pl-line);flex:none;}
.field{margin:10px 0;}
.field label{display:block;font-size:12.5px;font-weight:800;color:var(--pl-muted);margin-bottom:5px;}
.field input:not([type=checkbox]),.field select,.field textarea{width:100%;min-width:0;border:1px solid var(--pl-line);
  border-radius:13px;padding:11px 12px;background:color-mix(in srgb,var(--pl-card) 55%,var(--pl-bg));outline:none;}
.field textarea{min-height:74px;resize:vertical;}
.field input:focus,.field select:focus,.field textarea:focus{border-color:var(--pl-accent);}
.grid2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px;}
.sec-label{font-size:12px;font-weight:800;letter-spacing:.5px;text-transform:uppercase;
  color:var(--pl-muted);margin:18px 0 2px;border-top:1px solid var(--pl-line);padding-top:14px;}

/* gmaps paste box */
.paste-box{background:linear-gradient(135deg,color-mix(in srgb,#0ea5e9 10%,var(--pl-card)),color-mix(in srgb,#6366f1 12%,var(--pl-card)));
  border:1px solid color-mix(in srgb,#6366f1 30%,transparent);border-radius:14px;padding:12px;margin:10px 0 2px;}
.paste-box label{display:flex;align-items:center;gap:6px;font-size:12.5px;font-weight:800;color:var(--pl-muted);margin-bottom:7px;}
.paste-box label ha-icon{--mdc-icon-size:15px;}
.paste-row{display:flex;gap:7px;}
.paste-row input{flex:1;min-width:0;border:1px solid var(--pl-line);border-radius:11px;padding:10px 11px;
  background:var(--pl-card);outline:none;}
.paste-row button{flex:none;border-radius:11px;padding:0 14px;background:var(--pl-grad);color:#fff;font-weight:800;font-size:13.5px;}
.paste-status{font-size:12.5px;margin-top:6px;font-weight:600;color:var(--pl-muted);}
.paste-status.ok{color:#15803d;}

/* type picker grid */
.type-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;}
.type-tile{border:1px solid var(--pl-line);border-radius:14px;padding:10px 4px 8px;display:flex;flex-direction:column;
  align-items:center;gap:5px;background:color-mix(in srgb,var(--pl-card) 55%,var(--pl-bg));font-size:11px;font-weight:700;color:var(--pl-muted);}
.type-tile ha-icon{--mdc-icon-size:22px;color:var(--tc,#888);}
.type-tile.on{border-color:var(--tc,#888);background:color-mix(in srgb,var(--tc,#888) 13%,transparent);color:var(--pl-text);}

/* list select chips */
.pick-chips{display:flex;gap:6px;flex-wrap:wrap;}
.pick-chip{display:inline-flex;align-items:center;gap:7px;border:1px solid var(--pl-line);border-radius:999px;
  padding:7px 13px;font-size:13.5px;font-weight:700;background:color-mix(in srgb,var(--pl-card) 55%,var(--pl-bg));min-height:38px;color:var(--pl-muted);}
.pick-chip .ldot{width:9px;height:9px;border-radius:50%;}
.pick-chip.on{background:var(--lc,var(--pl-accent));border-color:var(--lc,var(--pl-accent));color:#fff;}
.pick-chip.newlist ha-icon{--mdc-icon-size:16px;}
.pick-chip .avatar{width:26px;height:26px;font-size:11px;}

/* tags editor */
.tagbox{border:1px solid var(--pl-line);border-radius:13px;background:color-mix(in srgb,var(--pl-card) 55%,var(--pl-bg));
  padding:7px;display:flex;flex-wrap:wrap;gap:6px;align-items:center;position:relative;}
.tagbox:focus-within{border-color:var(--pl-accent);}
.tchip{display:inline-flex;align-items:center;gap:5px;background:color-mix(in srgb,var(--pl-accent) 14%,transparent);
  color:var(--pl-text);border-radius:999px;padding:5px 7px 5px 11px;font-size:13px;font-weight:700;}
.tchip button{display:flex;width:18px;height:18px;border-radius:50%;align-items:center;justify-content:center;color:var(--pl-muted);}
.tchip button ha-icon{--mdc-icon-size:13px;}
.tagbox input{flex:1;min-width:130px;border:none;outline:none;background:none;padding:6px 4px;font-size:14px;}
.tag-sug{position:absolute;left:6px;right:6px;top:calc(100% + 4px);background:var(--pl-card);
  border:1px solid var(--pl-line);border-radius:13px;box-shadow:0 8px 26px rgba(0,0,0,.22);z-index:20;overflow:hidden;}
.tag-sug button{display:flex;width:100%;text-align:left;padding:10px 13px;font-size:13.5px;gap:8px;align-items:center;font-weight:600;}
.tag-sug button:hover,.tag-sug button.hl{background:color-mix(in srgb,var(--pl-accent) 9%,transparent);}
.tag-sug .cnt{margin-left:auto;color:var(--pl-muted);font-size:12px;}

/* price segment */
.price-seg{display:flex;gap:6px;}
.price-seg button{flex:1;border:1px solid var(--pl-line);border-radius:12px;padding:10px 0;font-weight:800;
  color:var(--pl-muted);background:color-mix(in srgb,var(--pl-card) 55%,var(--pl-bg));font-size:13.5px;}
.price-seg button.on{background:var(--pl-accent);border-color:var(--pl-accent);color:#fff;}

/* iOS date inputs ignore width with native appearance — flatten them. */
.field input[type=date]{appearance:none;-webkit-appearance:none;min-height:44px;}

/* stars input */
.stars{display:flex;gap:2px;}
.stars button{width:34px;height:34px;display:flex;align-items:center;justify-content:center;color:var(--pl-line);}
.stars button.on{color:#eab308;}
.stars button ha-icon{--mdc-icon-size:24px;}
.vp-row{display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid var(--pl-line);}
.vp-row:last-child{border-bottom:none;}
.vp-row .pick-chip{min-width:0;}
.vp-row .stars{margin-left:auto;}

/* geo box */
.geo-box{background:color-mix(in srgb,var(--pl-card) 55%,var(--pl-bg));border:1px solid var(--pl-line);
  border-radius:13px;padding:10px 12px;margin-top:8px;font-size:13.5px;}
.geo-box .cand{display:block;width:100%;text-align:left;padding:9px 10px;border-radius:10px;margin-top:4px;
  background:var(--pl-card);border:1px solid var(--pl-line);font-size:13px;line-height:1.35;}
.geo-box .cand:hover{border-color:var(--pl-accent);}
.geo-ok{color:#15803d;font-weight:800;}

/* lists manager */
.lm-row{display:flex;align-items:center;gap:11px;padding:11px 0;border-bottom:1px solid var(--pl-line);}
.lm-row:last-child{border-bottom:none;}
.lm-badge{width:38px;height:38px;border-radius:12px;display:flex;align-items:center;justify-content:center;color:#fff;flex:none;}
.lm-badge ha-icon{--mdc-icon-size:20px;}
.lm-main{flex:1;min-width:0;}
.lm-name{font-weight:800;font-size:14.5px;display:flex;align-items:center;gap:6px;flex-wrap:wrap;}
.lm-trip{font-size:11.5px;font-weight:700;color:#6366f1;background:color-mix(in srgb,#6366f1 12%,transparent);
  border-radius:999px;padding:2px 8px;}
.lm-sub{font-size:12px;color:var(--pl-muted);font-weight:600;}
.lm-actions{display:flex;gap:2px;flex:none;}
.lm-actions .icon-btn{width:38px;height:38px;border-radius:11px;}
.lm-actions .icon-btn ha-icon{--mdc-icon-size:19px;}
.lm-actions .off{color:var(--pl-muted);}
.swatches{display:flex;gap:8px;flex-wrap:wrap;}
.swatch{width:34px;height:34px;border-radius:50%;border:3px solid transparent;box-shadow:inset 0 0 0 2px var(--pl-card);}
.swatch.on{border-color:var(--pl-text);}
.icon-grid{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:6px;}
.icon-tile{border:1px solid var(--pl-line);border-radius:11px;padding:9px 0;display:flex;align-items:center;
  justify-content:center;color:var(--pl-muted);background:color-mix(in srgb,var(--pl-card) 55%,var(--pl-bg));}
.icon-tile.on{border-color:var(--pl-accent);color:var(--pl-accent);background:color-mix(in srgb,var(--pl-accent) 10%,transparent);}
.icon-tile ha-icon{--mdc-icon-size:20px;}
.srcline{display:flex;align-items:center;gap:7px;margin-top:6px;}
.srcline code{background:color-mix(in srgb,var(--pl-text) 7%,transparent);border-radius:7px;padding:3px 8px;
  font-size:12px;font-family:ui-monospace,Menlo,monospace;}
.codeblock{background:color-mix(in srgb,var(--pl-text) 7%,transparent);border-radius:11px;padding:10px 12px;
  font-size:12px;font-family:ui-monospace,Menlo,monospace;white-space:pre;overflow-x:auto;margin-top:8px;}

/* import rows */
.imp-row{display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid var(--pl-line);cursor:pointer;}
.imp-row:last-child{border-bottom:none;}
.imp-row input{width:20px;height:20px;accent-color:var(--pl-accent);flex:none;}
.imp-main{min-width:0;display:flex;flex-direction:column;flex:1;}
.imp-name{font-weight:700;font-size:14.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.imp-exists{color:var(--pl-accent);font-style:normal;font-size:11.5px;font-weight:800;
  background:color-mix(in srgb,var(--pl-accent) 14%,transparent);border-radius:999px;padding:2px 8px;margin-left:4px;}
.imp-sub{font-size:12.5px;color:var(--pl-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.drop{border:2px dashed var(--pl-line);border-radius:16px;padding:26px 14px;text-align:center;color:var(--pl-muted);
  font-size:13.5px;font-weight:600;cursor:pointer;}
.drop ha-icon{--mdc-icon-size:30px;display:block;margin:0 auto 8px;}
.drop:hover{border-color:var(--pl-accent);color:var(--pl-text);}

/* household */
.hh-row{display:flex;align-items:center;gap:10px;padding:9px 0;border-bottom:1px solid var(--pl-line);}
.hh-row:last-child{border-bottom:none;}
.hh-row .avatar{width:36px;height:36px;font-size:13px;}
.hh-name{flex:1;min-width:0;font-weight:700;font-size:14.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.hh-row select{max-width:40%;border:1px solid var(--pl-line);border-radius:10px;padding:8px;
  background:color-mix(in srgb,var(--pl-card) 55%,var(--pl-bg));font-size:13px;outline:none;}
.hh-row input[type=checkbox]{width:20px;height:20px;accent-color:var(--pl-accent);flex:none;}
.hh-prox{display:flex;align-items:center;gap:4px;flex:none;color:var(--pl-muted);}
.hh-prox ha-icon{--mdc-icon-size:17px;}
.linkline{display:block;margin-top:12px;font-size:13.5px;color:var(--pl-accent);text-decoration:none;font-weight:700;}

/* picker modal */
.pick-stage{text-align:center;padding:18px 0 8px;}
.pick-roll{font-size:22px;font-weight:800;min-height:60px;display:flex;align-items:center;justify-content:center;
  padding:0 10px;overflow-wrap:anywhere;}
.pick-sub{color:var(--pl-muted);font-size:13px;font-weight:600;margin-top:2px;min-height:18px;}
.pick-dice{margin:0 auto 8px;width:54px;height:54px;border-radius:17px;background:var(--pl-grad);color:#fff;
  display:flex;align-items:center;justify-content:center;box-shadow:0 6px 20px color-mix(in srgb,#6366f1 40%,transparent);}
.pick-dice ha-icon{--mdc-icon-size:30px;}
.pick-dice.rolling{animation:pl-shake .5s ease infinite;}
@keyframes pl-shake{0%,100%{transform:rotate(0)}25%{transform:rotate(-14deg)}75%{transform:rotate(14deg)}}

/* toast */
.toast{position:fixed;left:50%;transform:translateX(-50%);
  bottom:calc(92px + env(safe-area-inset-bottom));background:#26282d;color:#fff;border-radius:13px;
  padding:12px 18px;font-size:14px;z-index:900;box-shadow:0 6px 24px rgba(0,0,0,.4);
  display:flex;gap:14px;align-items:center;max-width:calc(100vw - 32px);}

/* ------------------------------------------------------------ narrow */
:host([data-narrow]) .body{grid-template-columns:1fr;}
:host([data-narrow]) .pane-list{border-right:none;display:none;}
:host([data-narrow]) .pane-map{display:none;}
:host([data-narrow][data-view=list]) .pane-list{display:block;}
:host([data-narrow][data-view=map]) .pane-map{display:block;}
:host([data-narrow]) .seg{display:flex;}
/* Mobile search: the magnifier swaps the brand for a full-width field in
   the same 56px row; the icon becomes a close button. */
:host([data-narrow]) .search{display:none;}
:host([data-narrow]) #btn-search{display:flex;}
:host([data-narrow][data-search]) .search{display:flex;flex:1;margin:0 2px 0 6px;}
:host([data-narrow][data-search]) .brand,
:host([data-narrow][data-search]) .spacer,
:host([data-narrow][data-search]) .menu-slot{display:none;}
:host([data-narrow][data-search]) .top-actions .icon-btn:not(#btn-search){display:none;}
:host([data-narrow]) .inspector{position:fixed;top:auto;left:0;right:0;bottom:0;width:100%;
  max-height:80dvh;border-radius:22px 22px 0 0;}
:host([data-narrow]) .brand h1{font-size:17px;}
@media(max-width:420px){.icon-btn{width:40px;}}
`;

class PlacesAssistantPanel extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._state = null;
    this._search = "";
    this._listFilter = "all";
    this._typeFilter = "all";
    this._tagFilter = new Set();
    this._smart = new Set();
    this._price = 0;
    this._sort = "name";
    this._selected = null;
    this._view = "list";
    this._unsub = null;
    this._shellBuilt = false;
    this._map = null;
    this._markers = new Map();
    this._deleteArmed = false;
    this._selectMode = false;
    this._selection = new Set();
    this._bulkArmed = false;
  }

  set hass(hass) {
    this._hass = hass;
    if (!this._shellBuilt) this._init();
    if (!this._unsub && hass) this._subscribe();
    if (this._shellBuilt) this._applyChrome();
  }
  get hass() { return this._hass; }
  set narrow(v) { this._narrow = v; if (this._shellBuilt) this._applyChrome(); }
  get narrow() { return this._narrow; }
  set route(v) { this._route = v; }
  get route() { return this._route; }
  set panel(v) { this._panel = v; }
  get panel() { return this._panel; }

  connectedCallback() {
    if (!this._shellBuilt && this._hass) this._init();
  }
  disconnectedCallback() {
    if (this._unsub) { try { this._unsub(); } catch (e) {} this._unsub = null; }
    if (this._map) { try { this._map.remove(); } catch (e) {} this._map = null; }
    this._markers.clear();
  }

  /* ---------------------------------------------------------------- i18n */
  _lang() {
    const raw = (this._hass && this._hass.language) || "en";
    return String(raw).split("-")[0].toLowerCase() === "nl" ? "nl" : "en";
  }
  t(key, ...args) {
    const table = STRINGS[this._lang()] || STRINGS.en;
    const v = key in table ? table[key] : STRINGS.en[key];
    return typeof v === "function" ? v(...args) : v;
  }
  _typeLabel(key) {
    return TYPE_LABELS[this._lang()][key] || TYPE_LABELS.en[key] || key;
  }
  _typeMeta(key) {
    return ((this._state && this._state.types) || {})[key] || { icon: "mdi:map-marker", color: "#64748b" };
  }
  _listById(listId) {
    return ((this._state && this._state.lists) || []).find((l) => l.id === listId) || null;
  }

  /* ------------------------------------------------------------ backend */
  async _subscribe() {
    try {
      this._unsub = await this._hass.connection.subscribeMessage(
        (state) => { this._state = state; this._onState(); },
        { type: "places_assistant/subscribe" }
      );
    } catch (e) {
      this._unsub = null;
    }
  }
  async _call(type, payload = {}) {
    return this._hass.callWS({ type: `places_assistant/${type}`, ...payload });
  }

  /* ------------------------------------------------------------- people */
  _mePerson() {
    const uid = this._hass && this._hass.user && this._hass.user.id;
    if (!uid) return null;
    for (const [eid, st] of Object.entries(this._hass.states)) {
      if (eid.startsWith("person.") && st.attributes.user_id === uid) return eid;
    }
    return null;
  }
  _members() {
    const hh = (this._state && this._state.household) || [];
    if (hh.length) return hh.map((m) => m.person_entity);
    return Object.keys((this._hass && this._hass.states) || {}).filter((e) => e.startsWith("person."));
  }
  _personName(entityId) {
    const st = this._hass.states[entityId];
    return (st && (st.attributes.friendly_name || entityId.split(".")[1])) || entityId.split(".")[1];
  }
  _avatarFor(entityId, size) {
    const st = this._hass.states[entityId];
    const pic = st && st.attributes.entity_picture;
    const nm = this._personName(entityId);
    if (pic) {
      return `<img class="avatar" style="width:${size}px;height:${size}px" src="${esc(pic)}" alt="" title="${esc(nm)}">`;
    }
    return `<span class="avatar" style="width:${size}px;height:${size}px;font-size:${Math.round(size * 0.4)}px;background:hsl(${hueOf(nm)} 52% 52%)" title="${esc(nm)}">${esc(initialsOf(nm))}</span>`;
  }

  /* -------------------------------------------------------------- shell */
  _init() {
    this._shellBuilt = true;
    ensureFonts();
    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <link rel="stylesheet" href="${URL_BASE}/leaflet.css">
      <div class="wrap">
        <header class="topbar">
          <div class="top">
            <span class="menu-slot" id="menu-slot"></span>
            <div class="brand"><span class="brand-badge"><ha-icon icon="mdi:map-marker-star"></ha-icon></span><h1>${this.t("appTitle")}</h1><span class="bcount" id="bcount"></span></div>
            <span class="spacer"></span>
            <div class="search"><ha-icon icon="mdi:magnify" style="--mdc-icon-size:19px;color:var(--pl-muted)"></ha-icon><input id="search" placeholder="${this.t("searchPlaceholder")}" autocomplete="off" enterkeyhint="search"></div>
            <div class="top-actions">
              <button class="icon-btn" id="btn-search" title="${this.t("searchPlaceholder")}"><ha-icon icon="mdi:magnify"></ha-icon></button>
              <button class="icon-btn" id="btn-select" title="${this.t("selectModeTitle")}"><ha-icon icon="mdi:checkbox-multiple-marked-outline"></ha-icon></button>
              <button class="icon-btn" id="btn-import" title="${this.t("importBtnTitle")}"><ha-icon icon="mdi:database-import-outline"></ha-icon></button>
              <button class="icon-btn" id="btn-settings" title="${this.t("settings")}"><ha-icon icon="mdi:cog-outline"></ha-icon></button>
            </div>
          </div>
          <nav class="filterbar">
            <div class="seg" id="view-seg">
              <button data-view="list" class="${this._view === "list" ? "active" : ""}">${this.t("viewList")}</button>
              <button data-view="map" class="${this._view === "map" ? "active" : ""}">${this.t("viewMap")}</button>
            </div>
            <div class="chips" id="list-chips"></div>
            <div class="chips" id="type-chips"></div>
            <div class="chips" id="smart-chips"></div>
            <select class="sortsel" id="sortsel" title="${this.t("sortLabel")}">
              <option value="name">${this.t("sortName")}</option>
              <option value="distance">${this.t("sortDistance")}</option>
              <option value="rating">${this.t("sortRating")}</option>
              <option value="newest">${this.t("sortNewest")}</option>
            </select>
          </nav>
        </header>
        <div class="body">
          <main class="pane-list" id="list"><div class="loading">${this.t("loading")}</div></main>
          <section class="pane-map">
            <div id="map"></div>
            <button class="map-fab" id="btn-fit" title="${this.t("fitMap")}"><ha-icon icon="mdi:fit-to-screen-outline"></ha-icon></button>
            <aside class="inspector hidden" id="inspector"></aside>
          </section>
        </div>
      </div>
      <button class="fab2" id="fab-pick" aria-label="${this.t("pickAria")}" title="${this.t("pickAria")}"><ha-icon icon="mdi:dice-5-outline"></ha-icon></button>
      <button class="fab" id="fab-add" aria-label="${this.t("addPlaceAria")}"><ha-icon icon="mdi:plus"></ha-icon></button>
      <div class="selbar hidden" id="selbar"></div>
      <div id="modal-root"></div>
      <div id="toast-root"></div>
    `;
    const $ = (s) => this.shadowRoot.getElementById(s);
    $("fab-add").addEventListener("click", () => this._openEditor(null));
    $("fab-pick").addEventListener("click", () => this._openPicker());
    $("btn-settings").addEventListener("click", () => this._openSettings());
    $("btn-select").addEventListener("click", () => this._toggleSelectMode());
    $("btn-import").addEventListener("click", () => this._openImport());
    $("btn-fit").addEventListener("click", () => this._fitMap());
    $("view-seg").addEventListener("click", (e) => {
      const b = e.target.closest("button[data-view]");
      if (b) this._setView(b.dataset.view);
    });
    $("sortsel").addEventListener("change", (e) => {
      this._sort = e.target.value;
      this._renderList();
    });
    $("btn-search").addEventListener("click", () => this._toggleSearch());
    $("search").addEventListener("input", (e) => { this._search = e.target.value; this._renderList(); this._renderMarkers(); });
    this._applyChrome();
    loadLeaflet().then(() => this._initMap()).catch(() => {});
    if (this._state) this._onState();
  }

  _applyChrome() {
    const slot = this.shadowRoot && this.shadowRoot.getElementById("menu-slot");
    if (!slot) return;
    if (!this._menuBtn) {
      this._menuBtn = document.createElement("ha-menu-button");
      slot.appendChild(this._menuBtn);
    }
    this._menuBtn.hass = this._hass;
    this._menuBtn.narrow = this._narrow ?? false;
    const narrow = this._narrow ?? window.matchMedia("(max-width: 870px)").matches;
    if (narrow) {
      this.setAttribute("data-narrow", "");
      if (!this.getAttribute("data-view")) this.setAttribute("data-view", this._view);
    } else {
      this.removeAttribute("data-narrow");
    }
  }

  _setView(view) {
    this._view = view;
    this.setAttribute("data-view", view);
    const seg = this.shadowRoot.getElementById("view-seg");
    if (seg) {
      for (const b of seg.querySelectorAll("button")) {
        b.classList.toggle("active", b.dataset.view === view);
      }
    }
    if (view === "map" && this._map) {
      requestAnimationFrame(() => { this._map.invalidateSize(); this._fitMap(true); });
    }
  }

  _toggleSearch() {
    const icon = this.shadowRoot.querySelector("#btn-search ha-icon");
    if (this.hasAttribute("data-search")) {
      this.removeAttribute("data-search");
      icon.setAttribute("icon", "mdi:magnify");
      const inp = this.shadowRoot.getElementById("search");
      if (inp.value) {
        inp.value = "";
        this._search = "";
        this._renderList();
        this._renderMarkers();
      }
    } else {
      this.setAttribute("data-search", "");
      icon.setAttribute("icon", "mdi:close");
      requestAnimationFrame(() => this.shadowRoot.getElementById("search").focus());
    }
  }

  /* ---------------------------------------------------------------- map */
  _initMap() {
    const el = this.shadowRoot.getElementById("map");
    if (!el || this._map || !window.L) return;
    const dark = !!(this._hass && this._hass.themes && this._hass.themes.darkMode);
    this._map = L.map(el, { zoomControl: false, attributionControl: true });
    L.control.zoom({ position: "bottomright" }).addTo(this._map);
    L.tileLayer(
      `https://basemaps.cartocdn.com/${dark ? "dark_all" : "light_all"}/{z}/{x}/{y}${L.Browser.retina ? "@2x" : ""}.png`,
      { attribution: "© OpenStreetMap, © CARTO", subdomains: "abcd", maxZoom: 19 }
    ).addTo(this._map);
    const home = this._homeCoords();
    this._map.setView(home || [52.37, 4.9], home ? 11 : 7);
    if (home) {
      L.marker(home, {
        icon: L.divIcon({ className: "pl-pin-home", html: '<div class="home-badge"><ha-icon icon="mdi:home"></ha-icon></div>', iconSize: [34, 34], iconAnchor: [17, 17] }),
        interactive: false,
      }).addTo(this._map);
    }
    if (typeof ResizeObserver !== "undefined") {
      this._ro = new ResizeObserver(() => { if (this._map) this._map.invalidateSize(); });
      this._ro.observe(el);
    }
    if (this._state) { this._renderMarkers(); this._fitMap(true); }
  }

  _homeCoords() {
    const h = this._state && this._state.home;
    if (h && typeof h.latitude === "number" && typeof h.longitude === "number") {
      return [h.latitude, h.longitude];
    }
    const c = this._hass && this._hass.config;
    if (c && typeof c.latitude === "number" && typeof c.longitude === "number") {
      return [c.latitude, c.longitude];
    }
    return null;
  }

  _markerIcon(p, selected) {
    const meta = this._typeMeta(p.type);
    const visited = (p.visited_by || []).length > 0;
    const inner = p.photo
      ? `<img src="${esc(p.photo)}" alt="">`
      : `<ha-icon icon="${esc(meta.icon)}"></ha-icon>`;
    const badge = visited ? `<span class="vbadge"><ha-icon icon="mdi:check-bold"></ha-icon></span>` : "";
    return L.divIcon({
      className: `pl-pin${selected ? " sel" : ""}${visited ? " visited" : ""}`,
      html: `<div class="dot" style="background:${esc(meta.color)};position:relative">${inner}${badge}</div>`,
      iconSize: [36, 36],
      iconAnchor: [18, 32],
    });
  }

  _renderMarkers() {
    if (!this._map || !window.L || !this._state) return;
    const seen = new Set();
    for (const p of this._filtered()) {
      if (p.latitude == null || p.longitude == null) continue;
      seen.add(p.id);
      const selected = this._selected === p.id;
      const existing = this._markers.get(p.id);
      if (existing) {
        existing.setLatLng([p.latitude, p.longitude]);
        existing.setIcon(this._markerIcon(p, selected));
      } else {
        const m = L.marker([p.latitude, p.longitude], {
          icon: this._markerIcon(p, selected),
          title: p.name,
        }).addTo(this._map);
        m.on("click", () => this._select(p.id, { fly: false }));
        this._markers.set(p.id, m);
      }
    }
    for (const [pid, m] of this._markers) {
      if (!seen.has(pid)) { this._map.removeLayer(m); this._markers.delete(pid); }
    }
  }

  _fitMap(quiet = false) {
    if (!this._map || !window.L) return;
    const pts = [...this._markers.values()].map((m) => m.getLatLng());
    const home = this._homeCoords();
    if (!pts.length && home) pts.push(L.latLng(home[0], home[1]));
    if (!pts.length) return;
    const bounds = L.latLngBounds(pts);
    this._map.fitBounds(bounds.pad(0.2), { maxZoom: 15, animate: !quiet });
  }

  /* -------------------------------------------------------------- state */
  _onState() {
    if (!this._shellBuilt || !this._state) return;
    if (this._selected && !this._place(this._selected)) {
      this._selected = null;
      this._hideInspector();
    }
    for (const pid of [...this._selection]) {
      if (!this._place(pid)) this._selection.delete(pid);
    }
    if (this._listFilter !== "all" && !this._listById(this._listFilter)) this._listFilter = "all";
    for (const tg of [...this._tagFilter]) {
      if (!(tg in (this._state.tags || {}))) this._tagFilter.delete(tg);
    }
    this._renderCounts();
    this._renderListChips();
    this._renderTypeChips();
    this._renderSmartChips();
    this._renderList();
    this._renderSelbar();
    this._renderMarkers();
    if (this._selected) this._renderInspector();
  }

  _place(pid) {
    return (this._state && this._state.places.find((p) => p.id === pid)) || null;
  }

  _distanceKm(p) {
    const home = this._homeCoords();
    if (!home || p.latitude == null || p.longitude == null) return null;
    return haversineKm(home[0], home[1], p.latitude, p.longitude);
  }
  _distLabel(p) {
    const km = this._distanceKm(p);
    if (km == null) return "";
    if (km < 1) return this.t("distM", Math.round(km * 1000));
    return this.t("distKm", km < 10 ? km.toFixed(1) : Math.round(km));
  }

  _renderCounts() {
    const bc = this.shadowRoot.getElementById("bcount");
    if (!bc) return;
    const places = this._state.places;
    const todo = places.filter((p) => !(p.visited_by || []).length).length;
    bc.textContent = `· ${places.length}`;
    bc.title = todo ? this.t("todoCount", todo) : "";
  }

  /* ------------------------------------------------------------- filters */
  _renderListChips() {
    const el = this.shadowRoot.getElementById("list-chips");
    const lists = this._state.lists || [];
    const chip = (key, label, n, color) =>
      `<button class="chip listchip ${this._listFilter === key ? "active" : ""}" data-list="${esc(key)}" style="--lc:${esc(color || "var(--pl-accent)")}">
        ${color ? `<span class="ldot" style="background:${esc(color)}"></span>` : ""}${label}${n != null ? ` <span class="chip-n">${n}</span>` : ""}</button>`;
    let html = chip("all", esc(this.t("all")), this._state.places.length, null);
    for (const l of lists) {
      const icon = l.trip_state ? `<ha-icon icon="mdi:airplane"></ha-icon> ` : "";
      html += chip(l.id, `${icon}${esc(l.name)}`, l.count, l.color);
    }
    html += `<button class="chip" id="chip-lists" title="${esc(this.t("manageLists"))}"><ha-icon icon="mdi:playlist-edit"></ha-icon></button>`;
    el.innerHTML = html;
    el.querySelectorAll(".chip[data-list]").forEach((b) =>
      b.addEventListener("click", () => {
        this._listFilter = b.dataset.list;
        this._renderListChips(); this._renderList(); this._renderMarkers();
      })
    );
    el.querySelector("#chip-lists").addEventListener("click", () => this._openListsManager());
  }

  _renderTypeChips() {
    const el = this.shadowRoot.getElementById("type-chips");
    const places = this._state.places;
    const counts = {};
    for (const p of places) counts[p.type] = (counts[p.type] || 0) + 1;
    // Type chips toggle (active chip tapped again = back to all), so the row
    // needs no second "Alle" chip next to the list filter's one.
    let html = "";
    for (const key of Object.keys(this._state.types || {})) {
      if (!counts[key]) continue;
      const m = this._typeMeta(key);
      html += `<button class="chip ${this._typeFilter === key ? "active" : ""}" data-type="${key}">
        <ha-icon icon="${esc(m.icon)}" style="color:${esc(m.color)}"></ha-icon> ${esc(this._typeLabel(key))} <span class="chip-n">${counts[key]}</span></button>`;
    }
    el.innerHTML = html ? `<span class="fsep"></span>${html}` : "";
    el.querySelectorAll(".chip[data-type]").forEach((b) =>
      b.addEventListener("click", () => {
        this._typeFilter = this._typeFilter === b.dataset.type ? "all" : b.dataset.type;
        this._renderTypeChips(); this._renderList(); this._renderMarkers();
      })
    );
  }

  _renderSmartChips() {
    const el = this.shadowRoot.getElementById("smart-chips");
    if (!(this._state.places || []).length) { el.innerHTML = ""; return; }
    const s = this._smart;
    const status = [
      ["todo", "mdi:checkbox-blank-circle-outline", this.t("fltTodo")],
      ["myTodo", "mdi:account-clock-outline", this.t("fltMyTodo")],
      ["visited", "mdi:check-circle-outline", this.t("fltVisited")],
    ];
    let html = `<span class="fsep"></span>`;
    html += status.map(([key, icon, label]) =>
      `<button class="chip ${s.has(key) ? "active" : ""}" data-smart="${key}">
        <ha-icon icon="${icon}"></ha-icon> ${esc(label)}</button>`).join("");
    html += `<button class="chip ${s.has("fav") ? "active" : ""}" data-smart="fav">
      <ha-icon icon="mdi:star${s.has("fav") ? "" : "-outline"}"></ha-icon> ${esc(this.t("fltFav"))}</button>`;
    for (let lvl = 1; lvl <= 4; lvl++) {
      html += `<button class="chip ${this._price === lvl ? "active" : ""}" data-price="${lvl}">${"€".repeat(lvl)}</button>`;
    }
    const tags = Object.entries(this._state.tags || {});
    if (tags.length) {
      html += `<span class="chip-sep"></span>`;
      const shown = tags.slice(0, 12);
      html += shown.map(([tg, n]) =>
        `<button class="chip tagchip ${this._tagFilter.has(tg) ? "active" : ""}" data-tag="${esc(tg)}">
          <ha-icon icon="mdi:pound"></ha-icon>${esc(tg)} <span class="chip-n">${n}</span></button>`).join("");
    }
    el.innerHTML = html;
    const exclusive = { todo: ["visited"], visited: ["todo", "myTodo"], myTodo: ["visited"] };
    el.querySelectorAll(".chip[data-smart]").forEach((b) =>
      b.addEventListener("click", () => {
        const key = b.dataset.smart;
        if (s.has(key)) s.delete(key);
        else {
          s.add(key);
          for (const other of exclusive[key] || []) s.delete(other);
        }
        this._renderSmartChips(); this._renderList(); this._renderMarkers();
      })
    );
    el.querySelectorAll(".chip[data-price]").forEach((b) =>
      b.addEventListener("click", () => {
        const lvl = Number(b.dataset.price);
        this._price = this._price === lvl ? 0 : lvl;
        this._renderSmartChips(); this._renderList(); this._renderMarkers();
      })
    );
    el.querySelectorAll(".chip[data-tag]").forEach((b) =>
      b.addEventListener("click", () => {
        const tg = b.dataset.tag;
        if (this._tagFilter.has(tg)) this._tagFilter.delete(tg);
        else this._tagFilter.add(tg);
        this._renderSmartChips(); this._renderList(); this._renderMarkers();
      })
    );
  }

  _filtered() {
    if (!this._state) return [];
    const q = this._search.trim().toLowerCase();
    const me = this._mePerson();
    let places = [...this._state.places];
    if (this._listFilter !== "all") {
      places = places.filter((p) => (p.lists || []).includes(this._listFilter));
    }
    if (this._typeFilter !== "all") {
      places = places.filter((p) => p.type === this._typeFilter);
    }
    if (this._price) places = places.filter((p) => (p.price || 0) === this._price);
    if (this._smart.size) {
      const s = this._smart;
      places = places.filter((p) => {
        const visited = (p.visited_by || []).length > 0;
        if (s.has("todo") && visited) return false;
        if (s.has("visited") && !visited) return false;
        if (s.has("myTodo") && me && (p.visited_by || []).includes(me)) return false;
        if (s.has("fav") && !p.favorite) return false;
        return true;
      });
    }
    if (this._tagFilter.size) {
      places = places.filter((p) => {
        const tags = new Set(p.tags || []);
        for (const tg of this._tagFilter) if (!tags.has(tg)) return false;
        return true;
      });
    }
    if (q) {
      places = places.filter((p) =>
        [p.name, p.address, p.notes, (p.tags || []).join(" ")]
          .some((v) => v && String(v).toLowerCase().includes(q))
      );
    }
    if (this._sort === "distance") {
      places.sort((a, b) =>
        (this._distanceKm(a) ?? 9e9) - (this._distanceKm(b) ?? 9e9) ||
        a.name.localeCompare(b.name)
      );
    } else if (this._sort === "rating") {
      places.sort((a, b) =>
        (b.rating_avg ?? -1) - (a.rating_avg ?? -1) || a.name.localeCompare(b.name)
      );
    } else if (this._sort === "newest") {
      places.sort((a, b) => String(b.created || "").localeCompare(String(a.created || "")));
    }
    return places;
  }

  /* ---------------------------------------------------------------- list */
  _tripStrip() {
    const lists = (this._state.lists || []).filter((l) => l.trip_state && !l.trip_state.past);
    if (!lists.length) return "";
    lists.sort((a, b) => (a.trip_state.active ? -1 : 1) - (b.trip_state.active ? -1 : 1) ||
      a.trip_state.days_until - b.trip_state.days_until);
    const l = lists[0];
    if (!l.trip_state.active && l.trip_state.days_until > 90) return "";
    const lang = this._lang();
    const sub = l.trip_state.active
      ? this.t("tripActive")
      : `${this.t("tripDays", l.trip_state.days_until)} · ${fmtDate(l.trip_state.start, lang)} – ${fmtDate(l.trip_state.end, lang)}`;
    return `<div class="tripstrip" data-list="${esc(l.id)}">
      <ha-icon icon="mdi:airplane-takeoff"></ha-icon>
      <div class="trip-main"><div class="trip-name">${esc(l.name)}</div><div class="trip-sub">${esc(sub)}</div></div>
      <span class="trip-count">${esc(this.t("listPlaces", l.count))}</span>
    </div>`;
  }

  _rowSub(p) {
    const meta = this._typeMeta(p.type);
    const bits = [];
    bits.push(`<span class="tdot" style="background:${esc(meta.color)}"></span>${esc(this._typeLabel(p.type))}`);
    if (p.price) bits.push(esc("€".repeat(p.price)));
    if (p.rating_avg != null) bits.push(`<span class="rt"><ha-icon icon="mdi:star"></ha-icon>${p.rating_avg}</span>`);
    const tags = p.tags || [];
    if (tags.length) {
      bits.push(esc("#" + tags.slice(0, 2).join(" #")) + (tags.length > 2 ? ` ${esc(this.t("moreTags", tags.length - 2))}` : ""));
    }
    return bits.join('<span style="opacity:.45">·</span>');
  }

  _renderList() {
    const el = this.shadowRoot.getElementById("list");
    if (!this._state) return;
    const all = this._state.places;
    if (!all.length) {
      el.innerHTML = `<div class="empty"><div class="big"><ha-icon icon="mdi:map-search-outline" style="--mdc-icon-size:56px"></ha-icon></div>
        <h3>${esc(this.t("emptyTitle"))}</h3><p>${esc(this.t("emptyBody"))}</p></div>`;
      return;
    }
    const places = this._filtered();
    let html = this._tripStrip();
    if (!places.length) {
      html += `<div class="empty"><p>${esc(this.t("noResults"))}</p></div>`;
    }
    for (const p of places) {
      const meta = this._typeMeta(p.type);
      const visited = (p.visited_by || []).length > 0;
      const checked = this._selection.has(p.id);
      const check = this._selectMode
        ? `<span class="rowcheck"><ha-icon icon="${checked ? "mdi:checkbox-marked" : "mdi:checkbox-blank-outline"}"></ha-icon></span>`
        : "";
      const thumbInner = p.photo
        ? `<img src="${esc(p.photo)}" alt="">`
        : `<ha-icon icon="${esc(meta.icon)}"></ha-icon>`;
      const vcheck = visited ? `<span class="vcheck"><ha-icon icon="mdi:check-bold"></ha-icon></span>` : "";
      const avatars = (p.visited_by || []).slice(0, 4).map((e) => this._avatarFor(e, 22)).join("");
      html += `
        <div class="row ${this._selected === p.id && !this._selectMode ? "sel" : ""} ${checked ? "checked" : ""}" data-id="${esc(p.id)}">
          ${check}
          <span class="thumb" style="background:${esc(meta.color)}">${thumbInner}${vcheck}</span>
          <div class="row-main">
            <div class="row-name">${p.favorite ? '<ha-icon class="fav" icon="mdi:star"></ha-icon>' : ""}<span style="min-width:0;overflow:hidden;text-overflow:ellipsis">${esc(p.name)}</span></div>
            <div class="row-sub">${this._rowSub(p)}</div>
          </div>
          <div class="row-side">
            ${avatars ? `<span class="avstack">${avatars}</span>` : ""}
            <span class="row-dist">${esc(this._distLabel(p))}</span>
          </div>
        </div>`;
    }
    el.innerHTML = html;
    el.querySelectorAll(".row").forEach((r) =>
      r.addEventListener("click", () => {
        if (this._selectMode) {
          const pid = r.dataset.id;
          if (this._selection.has(pid)) this._selection.delete(pid);
          else this._selection.add(pid);
          this._bulkArmed = false;
          this._renderList();
          this._renderSelbar();
        } else {
          this._select(r.dataset.id, { fly: true });
        }
      })
    );
    const strip = el.querySelector(".tripstrip");
    if (strip) strip.addEventListener("click", () => {
      this._listFilter = strip.dataset.list;
      this._renderListChips(); this._renderList(); this._renderMarkers();
    });
  }

  /* ----------------------------------------------------------- selection */
  _select(pid, opts = {}) {
    this._selected = pid;
    this._deleteArmed = false;
    const p = this._place(pid);
    this._renderList();
    this._renderMarkers();
    this._renderInspector();
    if (p && p.latitude != null && this._map && opts.fly !== false) {
      const narrow = this.hasAttribute("data-narrow");
      if (narrow && this._view !== "map") this._setView("map");
      requestAnimationFrame(() => {
        this._map.invalidateSize();
        this._map.flyTo([p.latitude, p.longitude], Math.max(this._map.getZoom(), 13), { duration: 0.6 });
      });
    }
  }

  _hideInspector() {
    const el = this.shadowRoot.getElementById("inspector");
    if (el) el.classList.add("hidden");
    this.removeAttribute("data-inspector");
  }

  _geoStateLabel(p) {
    if (p.latitude == null) return this.t("geoNone");
    if (p.geo_source === "auto") return this.t("geoAuto");
    if (p.geo_source === "gmaps") return this.t("geoGmaps");
    return this.t("geoManual");
  }

  _starsHtml(n) {
    let html = '<span class="visit-stars">';
    for (let i = 1; i <= 5; i++) {
      html += `<ha-icon icon="${i <= n ? "mdi:star" : "mdi:star-outline"}"></ha-icon>`;
    }
    return html + "</span>";
  }

  _renderInspector() {
    const el = this.shadowRoot.getElementById("inspector");
    const p = this._place(this._selected);
    if (!p) { this._hideInspector(); return; }
    el.classList.remove("hidden");
    this.setAttribute("data-inspector", "");
    const lang = this._lang();
    const meta = this._typeMeta(p.type);

    const cover = `<div class="ins-cover" style="${p.photo ? "" : `background:${esc(meta.color)}`}">
      ${p.photo ? `<img src="${esc(p.photo)}" alt="">` : `<span class="cover-icon"><ha-icon icon="${esc(meta.icon)}"></ha-icon></span>`}
    </div>`;

    const listTags = (p.lists || []).map((lid) => {
      const l = this._listById(lid);
      return l ? `<span class="tag listtag" style="background:${esc(l.color)}"><ha-icon icon="${esc(l.icon)}"></ha-icon>${esc(l.name)}</span>` : "";
    }).join("");
    const tagTags = (p.tags || []).map((tg) =>
      `<span class="tag"><ha-icon icon="mdi:pound"></ha-icon>${esc(tg)}</span>`).join("");

    const dest = p.latitude != null ? `${p.latitude},${p.longitude}` : encodeURIComponent(p.address || p.name);
    const visits = (p.visits || []).slice().reverse();
    const visitRows = visits.map((v) => {
      const bits = [];
      if (v.date) bits.push(fmtDate(v.date, lang));
      if (v.note) bits.push(v.note);
      if (v.by_name && v.by_name !== this._personName(v.person)) bits.push(this.t("visitBy", v.by_name));
      return `<div class="visit">
        ${this._avatarFor(v.person, 30)}
        <div class="visit-main">
          <div class="visit-top">${esc(this._personName(v.person))}${v.rating ? this._starsHtml(v.rating) : ""}</div>
          ${bits.length ? `<div class="visit-sub">${esc(bits.join(" · "))}</div>` : ""}
        </div>
        <button class="x" data-visit="${esc(v.id)}" title="${esc(this.t("remove"))}"><ha-icon icon="mdi:close"></ha-icon></button>
      </div>`;
    }).join("");

    const addedLine = p.added_by_name
      ? `<div class="muted small" style="margin-top:10px">${esc(this.t("addedBy", p.added_by_name))}${p.created ? ` · ${esc(fmtDate(p.created, lang))}` : ""}</div>`
      : "";

    el.innerHTML = `
      <button class="ins-close" id="ins-close" aria-label="${esc(this.t("close"))}"><ha-icon icon="mdi:close"></ha-icon></button>
      <div class="ins-scroll">
        ${cover}
        <div class="ins-head">
          <div class="ins-name">${esc(p.name)}</div>
          <button class="favbtn ${p.favorite ? "on" : ""}" id="ins-fav" title="${esc(this.t("fltFav"))}">
            <ha-icon icon="${p.favorite ? "mdi:star" : "mdi:star-outline"}"></ha-icon></button>
        </div>
        <div class="ins-meta">
          <span class="tag typetag" style="background:${esc(meta.color)}"><ha-icon icon="${esc(meta.icon)}"></ha-icon>${esc(this._typeLabel(p.type))}</span>
          ${p.price ? `<span class="tag">${esc("€".repeat(p.price))}</span>` : ""}
          ${p.rating_avg != null ? `<span class="tag rating"><ha-icon icon="mdi:star"></ha-icon>${p.rating_avg}</span>` : ""}
          ${this._distLabel(p) ? `<span class="tag"><ha-icon icon="mdi:map-marker-distance"></ha-icon>${esc(this._distLabel(p))}</span>` : ""}
          ${listTags}${tagTags}
        </div>
        <div class="ins-actions" style="margin-top:0">
          <a class="act primary" target="_blank" rel="noopener" href="${esc(p.gmaps || `https://www.google.com/maps/search/?api=1&query=${dest}`)}">
            <ha-icon icon="mdi:google-maps"></ha-icon>${esc(this.t("openGmaps"))}</a>
          ${p.website ? `<a class="act" target="_blank" rel="noopener" href="${esc(p.website)}"><ha-icon icon="mdi:web"></ha-icon>${esc(this.t("website"))}</a>` : ""}
          ${p.phone ? `<a class="act" href="tel:${esc(p.phone)}"><ha-icon icon="mdi:phone"></ha-icon>${esc(this.t("callBtn"))}</a>` : ""}
          ${p.address ? `<button class="act" id="ins-copy"><ha-icon icon="mdi:content-copy"></ha-icon>${esc(this.t("copyAddress"))}</button>` : ""}
        </div>
        ${p.address ? `<div class="muted small" style="margin-top:8px">${esc(p.address)} — ${esc(this._geoStateLabel(p))}</div>`
          : `<div class="muted small" style="margin-top:8px">${esc(this._geoStateLabel(p))}</div>`}
        <div class="ins-sec">
          <h4><ha-icon icon="mdi:check-circle-outline"></ha-icon>${esc(this.t("visits"))}</h4>
          ${visitRows || `<div class="muted small">${esc(this.t("noVisits"))}</div>`}
          <button class="been-btn" id="ins-been"><ha-icon icon="mdi:check-bold"></ha-icon> ${esc(this.t("beenHere"))}</button>
        </div>
        ${p.notes ? `<div class="ins-sec"><h4><ha-icon icon="mdi:note-text-outline"></ha-icon>${esc(this.t("notes"))}</h4><div class="ins-text">${esc(p.notes)}</div></div>` : ""}
        <div class="ins-sec">
          <label class="toggle-row"><input type="checkbox" id="ins-map-toggle" ${p.show_on_map ? "checked" : ""}>
            <ha-icon icon="mdi:map-marker-check-outline"></ha-icon><span>${esc(this.t("onHaMap"))}</span></label>
          ${addedLine}
        </div>
      </div>
      <div class="ins-foot">
        <button class="btn" id="ins-edit"><ha-icon icon="mdi:pencil-outline"></ha-icon> ${esc(this.t("edit"))}</button>
        <button class="btn danger ${this._deleteArmed ? "armed" : ""}" id="ins-del">
          <ha-icon icon="mdi:delete-outline"></ha-icon> ${esc(this._deleteArmed ? this.t("reallyRemove") : this.t("remove"))}</button>
      </div>`;

    const $ = (s) => el.querySelector(s);
    $("#ins-close").addEventListener("click", () => { this._selected = null; this._hideInspector(); this._renderList(); this._renderMarkers(); });
    $("#ins-edit").addEventListener("click", () => this._openEditor(p));
    $("#ins-del").addEventListener("click", () => this._deletePlace(p));
    $("#ins-fav").addEventListener("click", () => this._update(p.id, { favorite: !p.favorite }));
    $("#ins-been").addEventListener("click", () => this._openVisitModal(p));
    $("#ins-map-toggle").addEventListener("change", (e) =>
      this._update(p.id, { show_on_map: e.target.checked }));
    const copyBtn = $("#ins-copy");
    if (copyBtn) copyBtn.addEventListener("click", () => {
      navigator.clipboard && navigator.clipboard.writeText(p.address || "");
      this._toast(this.t("copied"));
    });
    el.querySelectorAll("[data-visit]").forEach((b) =>
      b.addEventListener("click", async () => {
        try {
          await this._call("remove_visit", { place_id: p.id, visit_id: b.dataset.visit });
          this._toast(this.t("visitRemoved"));
        } catch (e) {
          this._toast(this.t("errGeneric", e.message || e));
        }
      })
    );
  }

  async _update(pid, changes) {
    try {
      await this._call("update_place", { place_id: pid, changes });
    } catch (e) {
      this._toast(this.t("errGeneric", e.message || e));
    }
  }

  async _deletePlace(p) {
    if (!this._deleteArmed) {
      this._deleteArmed = true;
      this._renderInspector();
      setTimeout(() => { if (this._deleteArmed) { this._deleteArmed = false; if (this._selected === p.id) this._renderInspector(); } }, 3500);
      return;
    }
    this._deleteArmed = false;
    try {
      await this._call("remove_place", { place_id: p.id });
      this._toast(this.t("removedToast", p.name));
      this._selected = null;
      this._hideInspector();
    } catch (e) {
      this._toast(this.t("errGeneric", e.message || e));
    }
  }

  /* --------------------------------------------------------- visit modal */
  _openVisitModal(p) {
    const members = this._members();
    const me = this._mePerson();
    const today = (this._state && this._state.today) || new Date().toISOString().slice(0, 10);
    const selected = new Set(me && members.includes(me) ? [me] : []);
    const ratings = {};

    const overlay = this._openModal(`
      <div class="m-head"><h2>${esc(p.name)} — ${esc(this.t("beenHere"))}</h2>
        <button class="m-close" data-close><ha-icon icon="mdi:close"></ha-icon></button></div>
      <div class="m-body">
        <div class="field"><label>${esc(this.t("whoWasThere"))}</label><div id="vp-rows"></div></div>
        <div class="field"><label>${esc(this.t("visitDate"))}</label>
          <input type="date" id="vp-date" value="${esc(today)}"></div>
        <div class="field"><label>${esc(this.t("visitNote"))}</label>
          <input id="vp-note" placeholder="${esc(this.t("visitNotePh"))}" autocomplete="off"></div>
      </div>
      <div class="m-foot">
        <button class="btn" data-close>${esc(this.t("cancel"))}</button>
        <button class="btn primary" id="vp-save">${esc(this.t("saveVisit"))}</button>
      </div>
    `);

    const rowsEl = overlay.querySelector("#vp-rows");
    const renderRows = () => {
      rowsEl.innerHTML = members.map((e) => {
        const on = selected.has(e);
        let stars = "";
        if (on) {
          const cur = ratings[e] || 0;
          stars = `<span class="stars" data-person="${esc(e)}">` +
            [1, 2, 3, 4, 5].map((i) =>
              `<button type="button" class="${i <= cur ? "on" : ""}" data-star="${i}" title="${esc(this.t("ratingFor", this._personName(e)))}">
                <ha-icon icon="${i <= cur ? "mdi:star" : "mdi:star-outline"}"></ha-icon></button>`).join("") +
            "</span>";
        }
        return `<div class="vp-row">
          <button type="button" class="pick-chip ${on ? "on" : ""}" data-person="${esc(e)}" style="--lc:var(--pl-accent)">
            ${this._avatarFor(e, 26)}<span>${esc(this._personName(e))}</span></button>
          ${stars}
        </div>`;
      }).join("") || `<div class="muted small">${esc(this.t("noHousehold"))}</div>`;
      rowsEl.querySelectorAll(".pick-chip").forEach((c) =>
        c.addEventListener("click", () => {
          const e = c.dataset.person;
          if (selected.has(e)) { selected.delete(e); delete ratings[e]; }
          else selected.add(e);
          renderRows();
        })
      );
      rowsEl.querySelectorAll(".stars button").forEach((b) =>
        b.addEventListener("click", () => {
          const person = b.closest(".stars").dataset.person;
          const val = Number(b.dataset.star);
          ratings[person] = ratings[person] === val ? 0 : val;
          renderRows();
        })
      );
    };
    renderRows();

    overlay.querySelector("#vp-save").addEventListener("click", async () => {
      const persons = [...selected];
      if (!persons.length) return;
      const cleanRatings = {};
      for (const [k, v] of Object.entries(ratings)) if (v) cleanRatings[k] = v;
      try {
        await this._call("add_visit", {
          place_id: p.id,
          persons,
          date: overlay.querySelector("#vp-date").value || null,
          ratings: cleanRatings,
          note: overlay.querySelector("#vp-note").value.trim(),
        });
        this._toast(this.t("visitSaved"));
        this._closeModal(overlay);
      } catch (e) {
        this._toast(this.t("errGeneric", e.message || e));
      }
    });
  }

  /* -------------------------------------------------------------- editor */
  _openEditor(place) {
    const isNew = !place;
    const p = place || {
      name: "", type: "restaurant", lists: this._listFilter !== "all" ? [this._listFilter] : [],
      tags: [], address: "", website: "", phone: "", photo: "", notes: "",
      price: 0, favorite: false, show_on_map: true,
    };
    this._pendingGeo = null;   // manually picked coordinates
    this._pendingGmaps = null; // parsed google maps link result
    const chosenLists = new Set(p.lists || []);
    const chosenTags = [...(p.tags || [])];
    let chosenType = p.type;
    const initialType = p.type;
    let chosenPrice = p.price || 0;

    const pasteBox = isNew ? `
      <div class="paste-box">
        <label><ha-icon icon="mdi:google-maps"></ha-icon>${esc(this.t("pasteGmaps"))}</label>
        <div class="paste-row">
          <input id="gm-url" placeholder="${esc(this.t("pasteGmapsPh"))}" autocomplete="off" inputmode="url">
          <button type="button" id="gm-go">${esc(this.t("fetchLink"))}</button>
        </div>
        <div class="paste-status" id="gm-status"></div>
      </div>` : "";

    const overlay = this._openModal(`
      <div class="m-head"><h2>${esc(isNew ? this.t("addTitle") : this.t("editTitle"))}</h2>
        <button class="m-close" data-close><ha-icon icon="mdi:close"></ha-icon></button></div>
      <div class="m-body">
        ${pasteBox}
        <div class="field"><label>${esc(this.t("fName"))} *</label>
          <input id="f-name" value="${esc(p.name)}" autocomplete="off"></div>
        <div class="field"><label>${esc(this.t("fType"))}</label>
          <div class="type-grid" id="type-grid"></div></div>
        <div class="field"><label>${esc(this.t("fLists"))}</label>
          <div class="pick-chips" id="list-picks"></div></div>
        <div class="field"><label>${esc(this.t("fTags"))}</label>
          <div class="tagbox" id="tagbox"><input id="tag-input" placeholder="${esc(this.t("tagsPh"))}" autocomplete="off" enterkeyhint="enter"></div></div>
        <div class="field"><label>${esc(this.t("fAddress"))}</label>
          <input id="f-address" value="${esc(p.address)}" autocomplete="off"></div>
        <div class="geo-box" id="geo-box">
          <button type="button" class="act" id="geo-find"><ha-icon icon="mdi:map-search-outline"></ha-icon>${esc(this.t("findAddress"))}</button>
          <span class="muted small" id="geo-status" style="margin-left:8px">${esc(
            p.latitude != null ? this.t("geoFound") : this.t("geoWillAuto"))}</span>
          <div id="geo-cands"></div>
        </div>
        <div class="sec-label">${esc(this.t("fExtra"))}</div>
        <div class="grid2">
          <div class="field"><label>${esc(this.t("fWebsite"))}</label>
            <input id="f-website" value="${esc(p.website)}" placeholder="https://…" autocomplete="off" inputmode="url"></div>
          <div class="field"><label>${esc(this.t("fPhone"))}</label>
            <input id="f-phone" type="tel" value="${esc(p.phone)}"></div>
        </div>
        <div class="field"><label>${esc(this.t("fPhoto"))}</label>
          <input id="f-photo" value="${esc(p.photo)}" placeholder="https://…" autocomplete="off" inputmode="url"></div>
        <div class="field"><label>${esc(this.t("fPrice"))}</label>
          <div class="price-seg" id="price-seg"></div></div>
        <label class="toggle-row"><input type="checkbox" id="f-fav" ${p.favorite ? "checked" : ""}>
          <ha-icon icon="mdi:star-outline"></ha-icon><span>${esc(this.t("fFav"))}</span></label>
        <div class="field"><label>${esc(this.t("fNotes"))}</label>
          <textarea id="f-notes">${esc(p.notes)}</textarea></div>
        <label class="toggle-row"><input type="checkbox" id="f-map" ${p.show_on_map !== false ? "checked" : ""}>
          <ha-icon icon="mdi:map-marker-check-outline"></ha-icon><span>${esc(this.t("fShowOnMap"))}</span></label>
      </div>
      <div class="m-foot">
        <button class="btn" data-close>${esc(this.t("cancel"))}</button>
        <button class="btn primary" id="f-save">${esc(this.t("save"))}</button>
      </div>
    `);

    const $ = (s) => overlay.querySelector(s);

    /* type grid */
    const typeGrid = $("#type-grid");
    const renderTypes = () => {
      typeGrid.innerHTML = Object.keys(this._state.types || {}).map((key) => {
        const m = this._typeMeta(key);
        return `<button type="button" class="type-tile ${chosenType === key ? "on" : ""}" data-type="${key}" style="--tc:${esc(m.color)}">
          <ha-icon icon="${esc(m.icon)}"></ha-icon><span>${esc(this._typeLabel(key))}</span></button>`;
      }).join("");
      typeGrid.querySelectorAll(".type-tile").forEach((b) =>
        b.addEventListener("click", () => { chosenType = b.dataset.type; renderTypes(); })
      );
    };
    renderTypes();

    /* list picker (with inline "new list") */
    const listPicks = $("#list-picks");
    const renderListPicks = () => {
      const lists = this._state.lists || [];
      listPicks.innerHTML = lists.map((l) =>
        `<button type="button" class="pick-chip ${chosenLists.has(l.id) ? "on" : ""}" data-list="${esc(l.id)}" style="--lc:${esc(l.color)}">
          <span class="ldot" style="background:${esc(l.color)}"></span><span>${esc(l.name)}</span></button>`
      ).join("") + `<button type="button" class="pick-chip newlist" id="pk-new"><ha-icon icon="mdi:plus"></ha-icon><span>${esc(this.t("newList"))}</span></button>`;
      listPicks.querySelectorAll(".pick-chip[data-list]").forEach((c) =>
        c.addEventListener("click", () => {
          const lid = c.dataset.list;
          if (chosenLists.has(lid)) chosenLists.delete(lid);
          else chosenLists.add(lid);
          renderListPicks();
        })
      );
      listPicks.querySelector("#pk-new").addEventListener("click", () =>
        this._openListEditor(null, (newList) => { chosenLists.add(newList.id); renderListPicks(); })
      );
    };
    renderListPicks();

    /* tags editor with autocomplete */
    this._wireTagbox($("#tagbox"), $("#tag-input"), chosenTags);

    /* price segment */
    const priceSeg = $("#price-seg");
    const renderPrice = () => {
      priceSeg.innerHTML = [0, 1, 2, 3, 4].map((lvl) =>
        `<button type="button" class="${chosenPrice === lvl ? "on" : ""}" data-lvl="${lvl}">${lvl === 0 ? "—" : esc("€".repeat(lvl))}</button>`).join("");
      priceSeg.querySelectorAll("button").forEach((b) =>
        b.addEventListener("click", () => { chosenPrice = Number(b.dataset.lvl); renderPrice(); })
      );
    };
    renderPrice();

    /* google maps paste */
    if (isNew) {
      const doFetch = async () => {
        const url = $("#gm-url").value.trim();
        const status = $("#gm-status");
        if (!url) return;
        status.className = "paste-status";
        status.textContent = this.t("fetching");
        try {
          const res = await this._call("parse_gmaps", { url });
          this._pendingGmaps = res;
          if (res.name && !$("#f-name").value.trim()) $("#f-name").value = res.name;
          if (res.address && !$("#f-address").value.trim()) $("#f-address").value = res.address;
          // Adopt the detected type unless the user already picked one.
          if (res.type && chosenType === initialType) { chosenType = res.type; renderTypes(); }
          if (res.latitude != null) {
            this._pendingGeo = { latitude: res.latitude, longitude: res.longitude, source: "gmaps" };
            $("#geo-status").innerHTML = `<span class="geo-ok">${esc(this.t("geoFound"))}</span>`;
          }
          if (!res.name && res.latitude == null) {
            status.textContent = this.t("linkNothing");
            return;
          }
          status.className = "paste-status ok";
          const bits = [res.name, res.address].filter(Boolean).join(" · ");
          status.textContent = `${this.t("linkOk")} ${bits}`;
        } catch (e) {
          status.textContent = this.t("linkFail", e.message || e);
        }
      };
      $("#gm-go").addEventListener("click", doFetch);
      $("#gm-url").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); doFetch(); } });
      $("#gm-url").addEventListener("paste", () => setTimeout(doFetch, 60));
    }

    /* geocode search */
    $("#geo-find").addEventListener("click", async () => {
      const q = $("#f-address").value.trim() || $("#f-name").value.trim();
      const status = $("#geo-status");
      const cands = $("#geo-cands");
      if (!q) return;
      status.textContent = this.t("searching");
      cands.innerHTML = "";
      try {
        const res = await this._call("geocode", { query: q });
        const results = res.results || [];
        if (!results.length) {
          status.textContent = this.t("geoFailed", "0 hits");
          return;
        }
        status.textContent = this.t("geoPick");
        cands.innerHTML = results.map((r, i) =>
          `<button type="button" class="cand" data-i="${i}"><ha-icon icon="mdi:map-marker-outline" style="--mdc-icon-size:15px"></ha-icon> ${esc(r.label)}</button>`).join("");
        cands.querySelectorAll(".cand").forEach((b) =>
          b.addEventListener("click", () => {
            const r = results[Number(b.dataset.i)];
            this._pendingGeo = { latitude: r.latitude, longitude: r.longitude, source: "manual" };
            cands.innerHTML = "";
            status.innerHTML = `<span class="geo-ok">${esc(this.t("geoFound"))}</span> <span class="muted">${esc(r.label)}</span>`;
          })
        );
      } catch (e) {
        status.textContent = this.t("geoFailed", e.message || e);
      }
    });

    /* save */
    $("#f-save").addEventListener("click", async () => {
      const name = $("#f-name").value.trim();
      if (!name) { this._toast(this.t("nameRequired")); return; }
      const data = {
        name,
        type: chosenType,
        lists: [...chosenLists],
        tags: [...chosenTags],
        address: $("#f-address").value.trim(),
        website: $("#f-website").value.trim(),
        phone: $("#f-phone").value.trim(),
        photo: $("#f-photo").value.trim(),
        notes: $("#f-notes").value.trim(),
        price: chosenPrice,
        favorite: $("#f-fav").checked,
        show_on_map: $("#f-map").checked,
      };
      if (this._pendingGeo) {
        data.latitude = this._pendingGeo.latitude;
        data.longitude = this._pendingGeo.longitude;
        data.geo_source = this._pendingGeo.source;
      }
      if (this._pendingGmaps && this._pendingGmaps.url) {
        data.gmaps_url = this._pendingGmaps.url;
      }
      try {
        if (isNew) {
          const res = await this._call("add_place", { place: data });
          this._selected = res.place.id;
        } else {
          await this._call("update_place", { place_id: p.id, changes: data });
        }
        this._toast(this.t("saved"));
        this._closeModal(overlay);
      } catch (e) {
        this._toast(this.t("errGeneric", e.message || e));
      }
    });
  }

  /* Tags editor: chips + free typing + autocomplete from existing tags. */
  _wireTagbox(box, input, chosen) {
    let sugEl = null;
    let hlIndex = -1;
    const allTags = () => Object.entries((this._state && this._state.tags) || {});

    const closeSug = () => { if (sugEl) { sugEl.remove(); sugEl = null; hlIndex = -1; } };

    const render = () => {
      box.querySelectorAll(".tchip").forEach((c) => c.remove());
      for (const tg of chosen) {
        const chip = document.createElement("span");
        chip.className = "tchip";
        chip.innerHTML = `<span></span><button type="button" tabindex="-1"><ha-icon icon="mdi:close"></ha-icon></button>`;
        chip.querySelector("span").textContent = tg;
        chip.querySelector("button").addEventListener("click", () => {
          const i = chosen.indexOf(tg);
          if (i >= 0) chosen.splice(i, 1);
          render();
        });
        box.insertBefore(chip, input);
      }
    };

    const addTag = (raw) => {
      const tg = String(raw || "").trim().toLowerCase().replace(/\s+/g, " ");
      if (!tg) return;
      if (!chosen.includes(tg)) chosen.push(tg);
      input.value = "";
      closeSug();
      render();
      input.focus();
    };

    const showSug = () => {
      const q = input.value.trim().toLowerCase();
      const matches = allTags()
        .filter(([tg]) => !chosen.includes(tg) && (!q || tg.includes(q)))
        .slice(0, 6);
      closeSug();
      if (!matches.length) return;
      sugEl = document.createElement("div");
      sugEl.className = "tag-sug";
      sugEl.innerHTML = matches.map(([tg, n], i) =>
        `<button type="button" data-tag="${esc(tg)}" data-i="${i}"><ha-icon icon="mdi:pound" style="--mdc-icon-size:14px;color:var(--pl-muted)"></ha-icon><span></span><span class="cnt">${n}</span></button>`).join("");
      [...sugEl.querySelectorAll("button")].forEach((b, i) => {
        b.querySelector("span").textContent = matches[i][0];
        b.addEventListener("mousedown", (e) => { e.preventDefault(); addTag(b.dataset.tag); });
      });
      box.appendChild(sugEl);
    };

    input.addEventListener("input", showSug);
    input.addEventListener("focus", showSug);
    input.addEventListener("blur", () => setTimeout(closeSug, 150));
    input.addEventListener("keydown", (e) => {
      const buttons = sugEl ? [...sugEl.querySelectorAll("button")] : [];
      if (e.key === "ArrowDown" && buttons.length) {
        e.preventDefault();
        hlIndex = (hlIndex + 1) % buttons.length;
        buttons.forEach((b, i) => b.classList.toggle("hl", i === hlIndex));
      } else if (e.key === "ArrowUp" && buttons.length) {
        e.preventDefault();
        hlIndex = (hlIndex - 1 + buttons.length) % buttons.length;
        buttons.forEach((b, i) => b.classList.toggle("hl", i === hlIndex));
      } else if (e.key === "Enter" || e.key === ",") {
        e.preventDefault();
        if (hlIndex >= 0 && buttons[hlIndex]) addTag(buttons[hlIndex].dataset.tag);
        else addTag(input.value);
      } else if (e.key === "Backspace" && !input.value && chosen.length) {
        chosen.pop();
        render();
      }
    });
    render();
  }

  /* ------------------------------------------------------- lists manager */
  _openListsManager() {
    const overlay = this._openModal(`
      <div class="m-head"><h2>${esc(this.t("listsManagerTitle"))}</h2>
        <button class="m-close" data-close><ha-icon icon="mdi:close"></ha-icon></button></div>
      <div class="m-body">
        <div id="lm-rows"></div>
        <div class="sec-label">${esc(this.t("mapLayersTitle"))}</div>
        <p class="muted small" style="margin:6px 0 0">${esc(this.t("mapLayersIntro"))}</p>
        <div class="codeblock" id="lm-yaml"></div>
      </div>
      <div class="m-foot">
        <button class="btn" data-close>${esc(this.t("close"))}</button>
        <button class="btn primary" id="lm-new"><ha-icon icon="mdi:plus"></ha-icon> ${esc(this.t("newList"))}</button>
      </div>
    `);

    const renderRows = () => {
      const lists = (this._state && this._state.lists) || [];
      const rowsEl = overlay.querySelector("#lm-rows");
      const lang = this._lang();
      if (!lists.length) {
        rowsEl.innerHTML = `<p class="muted small" style="padding:8px 0">${esc(this.t("noLists"))}</p>`;
      } else {
        rowsEl.innerHTML = lists.map((l) => {
          let tripBadge = "";
          if (l.trip_state) {
            const ts = l.trip_state;
            const label = ts.active ? this.t("tripActive")
              : ts.past ? this.t("tripPast")
              : this.t("tripDays", ts.days_until);
            tripBadge = `<span class="lm-trip">✈️ ${esc(label)}</span>`;
          }
          return `<div class="lm-row" data-list="${esc(l.id)}">
            <span class="lm-badge" style="background:${esc(l.color)}"><ha-icon icon="${esc(l.icon)}"></ha-icon></span>
            <div class="lm-main">
              <div class="lm-name">${esc(l.name)} ${tripBadge}</div>
              <div class="lm-sub">${esc(this.t("listPlaces", l.count))}${l.show_on_map ? "" : ` · ${esc(this.t("listNoMap"))}`}</div>
            </div>
            <div class="lm-actions">
              <button class="icon-btn ${l.show_on_map ? "" : "off"}" data-act="map" title="${esc(this.t("listOnMap"))}">
                <ha-icon icon="${l.show_on_map ? "mdi:map-marker-check" : "mdi:map-marker-off-outline"}"></ha-icon></button>
              <button class="icon-btn" data-act="edit" title="${esc(this.t("edit"))}"><ha-icon icon="mdi:pencil-outline"></ha-icon></button>
            </div>
          </div>`;
        }).join("");
      }
      const yaml = ["type: map", "geo_location_sources:"]
        .concat(lists.filter((l) => l.show_on_map).map((l) => `  - ${l.source}`))
        .concat(["  - places_assistant"]).join("\n");
      overlay.querySelector("#lm-yaml").textContent = yaml;
      rowsEl.querySelectorAll(".lm-row").forEach((row) => {
        const lst = this._listById(row.dataset.list);
        row.querySelector('[data-act="edit"]').addEventListener("click", () =>
          this._openListEditor(lst, () => renderRows()));
        row.querySelector('[data-act="map"]').addEventListener("click", async () => {
          try {
            await this._call("update_list", { list_id: lst.id, changes: { show_on_map: !lst.show_on_map } });
            setTimeout(renderRows, 120);
          } catch (e) {
            this._toast(this.t("errGeneric", e.message || e));
          }
        });
      });
    };
    renderRows();
    this._lmRefresh = renderRows;
    overlay.addEventListener("pl-modal-closed", () => { this._lmRefresh = null; });
    overlay.querySelector("#lm-new").addEventListener("click", () =>
      this._openListEditor(null, () => renderRows()));
  }

  _openListEditor(lst, onDone) {
    const isNew = !lst;
    const lang = this._lang();
    let color = (lst && lst.color) || LIST_COLORS[(((this._state || {}).lists || []).length) % LIST_COLORS.length];
    let icon = (lst && lst.icon) || "mdi:map-marker-multiple";
    let armed = false;
    const trip = (lst && lst.trip) || {};

    const overlay = this._openModal(`
      <div class="m-head"><h2>${esc(isNew ? this.t("newList") : lst.name)}</h2>
        <button class="m-close" data-close><ha-icon icon="mdi:close"></ha-icon></button></div>
      <div class="m-body">
        <div class="field"><label>${esc(this.t("listName"))} *</label>
          <input id="l-name" value="${esc((lst && lst.name) || "")}" autocomplete="off"></div>
        <div class="field"><label>${esc(this.t("listColor"))}</label>
          <div class="swatches" id="l-swatches"></div></div>
        <div class="field"><label>${esc(this.t("listIcon"))}</label>
          <div class="icon-grid" id="l-icons"></div></div>
        <div class="sec-label">${esc(this.t("listTrip"))}</div>
        <div class="grid2">
          <div class="field"><label>${esc(this.t("tripStart"))}</label>
            <input type="date" id="l-start" value="${esc(trip.start || "")}"></div>
          <div class="field"><label>${esc(this.t("tripEnd"))}</label>
            <input type="date" id="l-end" value="${esc(trip.end || "")}"></div>
        </div>
        <label class="toggle-row"><input type="checkbox" id="l-map" ${!lst || lst.show_on_map ? "checked" : ""}>
          <ha-icon icon="mdi:map-marker-check-outline"></ha-icon><span>${esc(this.t("listOnMap"))}</span></label>
        ${lst ? `<div class="srcline"><span class="muted small">${esc(this.t("listSource"))}</span><code>${esc(lst.source || "places_" + lst.slug)}</code></div>` : ""}
        ${lst ? `<button class="btn danger" id="l-del" style="margin-top:16px;width:100%"><ha-icon icon="mdi:delete-outline"></ha-icon> ${esc(this.t("deleteList"))}</button>` : ""}
      </div>
      <div class="m-foot">
        <button class="btn" data-close>${esc(this.t("cancel"))}</button>
        <button class="btn primary" id="l-save">${esc(this.t("save"))}</button>
      </div>
    `);

    const $ = (s) => overlay.querySelector(s);
    const renderSwatches = () => {
      $("#l-swatches").innerHTML = LIST_COLORS.map((c) =>
        `<button type="button" class="swatch ${color === c ? "on" : ""}" data-c="${c}" style="background:${c}"></button>`).join("");
      $("#l-swatches").querySelectorAll(".swatch").forEach((b) =>
        b.addEventListener("click", () => { color = b.dataset.c; renderSwatches(); }));
    };
    const renderIcons = () => {
      $("#l-icons").innerHTML = LIST_ICONS.map((ic) =>
        `<button type="button" class="icon-tile ${icon === ic ? "on" : ""}" data-ic="${ic}"><ha-icon icon="${ic}"></ha-icon></button>`).join("");
      $("#l-icons").querySelectorAll(".icon-tile").forEach((b) =>
        b.addEventListener("click", () => { icon = b.dataset.ic; renderIcons(); }));
    };
    renderSwatches();
    renderIcons();

    $("#l-save").addEventListener("click", async () => {
      const name = $("#l-name").value.trim();
      if (!name) { this._toast(this.t("nameRequired")); return; }
      const start = $("#l-start").value || null;
      const end = $("#l-end").value || null;
      const payload = {
        name, color, icon,
        show_on_map: $("#l-map").checked,
        trip: start || end ? { start, end } : null,
      };
      try {
        let saved;
        if (isNew) {
          const res = await this._call("add_list", { list: payload });
          saved = res.list;
        } else {
          const res = await this._call("update_list", { list_id: lst.id, changes: payload });
          saved = res.list;
        }
        this._toast(this.t("listSaved"));
        this._closeModal(overlay);
        if (onDone) setTimeout(() => onDone(saved), 120);
      } catch (e) {
        this._toast(this.t("errGeneric", e.message || e));
      }
    });

    const delBtn = $("#l-del");
    if (delBtn) delBtn.addEventListener("click", async () => {
      if (!armed) {
        armed = true;
        delBtn.classList.add("armed");
        delBtn.innerHTML = `<ha-icon icon="mdi:delete-outline"></ha-icon> ${esc(this.t("reallyDeleteList"))}`;
        setTimeout(() => {
          if (armed && delBtn.isConnected) {
            armed = false;
            delBtn.classList.remove("armed");
            delBtn.innerHTML = `<ha-icon icon="mdi:delete-outline"></ha-icon> ${esc(this.t("deleteList"))}`;
          }
        }, 3500);
        return;
      }
      try {
        await this._call("remove_list", { list_id: lst.id });
        this._toast(this.t("listRemoved"));
        this._closeModal(overlay);
        if (onDone) setTimeout(() => onDone(null), 120);
      } catch (e) {
        this._toast(this.t("errGeneric", e.message || e));
      }
    });
  }

  /* ------------------------------------------------------------- import */
  _openImport() {
    const overlay = this._openModal(`
      <div class="m-head"><h2>${esc(this.t("importTitle"))}</h2>
        <button class="m-close" data-close><ha-icon icon="mdi:close"></ha-icon></button></div>
      <div class="m-body">
        <p class="muted small" style="margin:2px 0 12px">${esc(this.t("importIntro"))}</p>
        <div class="drop" id="imp-drop"><ha-icon icon="mdi:tray-arrow-down"></ha-icon>CSV / JSON / GeoJSON</div>
        <input type="file" id="imp-file" accept=".csv,.json,.geojson,text/csv,application/json,application/geo+json" multiple hidden>
        <div id="imp-stage"></div>
      </div>
      <div class="m-foot" id="imp-foot" style="display:none">
        <button class="btn" data-close>${esc(this.t("cancel"))}</button>
        <button class="btn primary" id="imp-go"></button>
      </div>
    `);
    const $ = (s) => overlay.querySelector(s);
    $("#imp-drop").addEventListener("click", () => $("#imp-file").click());
    $("#imp-file").addEventListener("change", async (e) => {
      const files = [...(e.target.files || [])];
      e.target.value = "";
      if (!files.length) return;
      const texts = await Promise.all(files.map((f) => f.text()));
      let candidates = [];
      try {
        for (const text of texts) {
          const res = await this._call("parse_takeout", { text });
          candidates = candidates.concat(res.places || []);
        }
      } catch (err) {
        this._toast(this.t("errGeneric", err.message || err));
        return;
      }
      if (!candidates.length) { this._toast(this.t("importNone")); return; }
      this._renderImportPreview(overlay, candidates);
    });
  }

  _renderImportPreview(overlay, candidates) {
    const $ = (s) => overlay.querySelector(s);
    const chosenLists = new Set(this._listFilter !== "all" ? [this._listFilter] : []);
    const typeOpts = Object.keys(this._state.types || {}).map((key) =>
      `<option value="${key}" ${key === "other" ? "selected" : ""}>${esc(this._typeLabel(key))}</option>`).join("");

    const rows = candidates.map((c, i) => {
      const sub = [
        c.latitude != null ? null : this.t("importNoCoords"),
        c.address, c.notes,
      ].filter(Boolean).join(" · ");
      return `<label class="imp-row">
        <input type="checkbox" data-i="${i}" ${c.exists ? "" : "checked"}>
        <span class="imp-main">
          <span class="imp-name">${esc(c.name)}${c.exists ? ` <i class="imp-exists">${esc(this.t("importExists"))}</i>` : ""}</span>
          ${sub ? `<span class="imp-sub">${esc(sub)}</span>` : ""}
        </span>
      </label>`;
    }).join("");

    $("#imp-drop").style.display = "none";
    $("#imp-stage").innerHTML = `
      <p class="muted small" style="margin:10px 0 8px">${esc(this.t("importFound", candidates.length))}</p>
      <div class="field"><label>${esc(this.t("importToLists"))}</label><div class="pick-chips" id="imp-lists"></div></div>
      <div class="field"><label>${esc(this.t("importType"))}</label><select id="imp-type">${typeOpts}</select></div>
      <div id="imp-list">${rows}</div>
    `;
    $("#imp-foot").style.display = "flex";

    const renderListPicks = () => {
      const lists = this._state.lists || [];
      const el = $("#imp-lists");
      el.innerHTML = lists.map((l) =>
        `<button type="button" class="pick-chip ${chosenLists.has(l.id) ? "on" : ""}" data-list="${esc(l.id)}" style="--lc:${esc(l.color)}">
          <span class="ldot" style="background:${esc(l.color)}"></span><span>${esc(l.name)}</span></button>`
      ).join("") + `<button type="button" class="pick-chip newlist" id="imp-new"><ha-icon icon="mdi:plus"></ha-icon><span>${esc(this.t("newList"))}</span></button>`;
      el.querySelectorAll(".pick-chip[data-list]").forEach((c) =>
        c.addEventListener("click", () => {
          const lid = c.dataset.list;
          if (chosenLists.has(lid)) chosenLists.delete(lid);
          else chosenLists.add(lid);
          renderListPicks();
        })
      );
      el.querySelector("#imp-new").addEventListener("click", () =>
        this._openListEditor(null, (newList) => { if (newList) chosenLists.add(newList.id); renderListPicks(); })
      );
    };
    renderListPicks();

    const goBtn = $("#imp-go");
    const countSel = () => overlay.querySelectorAll("#imp-list input:checked").length;
    const refresh = () => {
      const n = countSel();
      goBtn.textContent = this.t("importGo", n);
      goBtn.disabled = !n;
    };
    $("#imp-list").addEventListener("change", refresh);
    refresh();

    goBtn.addEventListener("click", async () => {
      const picked = [...overlay.querySelectorAll("#imp-list input:checked")]
        .map((cb) => candidates[Number(cb.dataset.i)]);
      if (!picked.length) return;
      goBtn.disabled = true;
      try {
        const res = await this._call("import_places", {
          places: picked,
          list_ids: [...chosenLists],
          place_type: $("#imp-type").value,
        });
        this._toast(this.t("importedToast", res.count, res.geocoding));
        this._closeModal(overlay);
      } catch (e) {
        goBtn.disabled = false;
        this._toast(this.t("errGeneric", e.message || e));
      }
    });
  }

  /* ------------------------------------------------------------ settings */
  _openSettings() {
    const personEntities = Object.keys(this._hass.states).filter((e) => e.startsWith("person."));
    const household = (this._state && this._state.household) || [];
    const byEntity = Object.fromEntries(household.map((h) => [h.person_entity, h]));
    const notifyServices = Object.keys((this._hass.services || {}).notify || {})
      .filter((s) => s !== "persistent_notification" && s !== "notify" && s !== "send_message")
      .map((s) => `notify.${s}`).sort();

    const rows = personEntities.map((e) => {
      const row = byEntity[e] || {};
      const opts = [`<option value="">${esc(this.t("noPush"))}</option>`]
        .concat(notifyServices.map((s) =>
          `<option value="${esc(s)}" ${row.notify_service === s ? "selected" : ""}>${esc(s.replace("notify.", ""))}</option>`))
        .join("");
      const enabled = row.person_entity ? row.enabled !== false : false;
      const prox = row.person_entity ? row.proximity !== false : true;
      return `<div class="hh-row" data-entity="${esc(e)}">
        <input type="checkbox" class="hh-en" ${enabled ? "checked" : ""}>
        ${this._avatarFor(e, 36)}<span class="hh-name">${esc(this._personName(e))}</span>
        <label class="hh-prox" title="${esc(this.t("proximityCol"))}">
          <ha-icon icon="mdi:radar"></ha-icon><input type="checkbox" class="hh-px" ${prox ? "checked" : ""}></label>
        <select>${opts}</select>
      </div>`;
    }).join("");

    const overlay = this._openModal(`
      <div class="m-head"><h2>${esc(this.t("settings"))}</h2>
        <button class="m-close" data-close><ha-icon icon="mdi:close"></ha-icon></button></div>
      <div class="m-body">
        <p class="muted small" style="margin:4px 0 10px">${esc(this.t("settingsIntro"))}</p>
        ${rows || `<p class="muted">${esc(this.t("noHousehold"))}</p>`}
        <a class="linkline" href="/config/integrations/integration/places_assistant">${esc(this.t("openHaOptions"))}</a>
      </div>
      <div class="m-foot">
        <button class="btn" data-close>${esc(this.t("cancel"))}</button>
        <button class="btn primary" id="hh-save">${esc(this.t("save"))}</button>
      </div>
    `);

    overlay.querySelector("#hh-save").addEventListener("click", async () => {
      const rowsEl = [...overlay.querySelectorAll(".hh-row")];
      const householdOut = rowsEl.map((r) => ({
        person_entity: r.dataset.entity,
        notify_service: r.querySelector("select").value,
        enabled: r.querySelector(".hh-en").checked,
        proximity: r.querySelector(".hh-px").checked,
      })).filter((r) => r.enabled || r.notify_service);
      try {
        await this._call("set_household", { household: householdOut });
        this._toast(this.t("settingsSaved"));
        this._closeModal(overlay);
      } catch (e) {
        this._toast(this.t("errGeneric", e.message || e));
      }
    });
  }

  /* -------------------------------------------------------------- picker */
  _openPicker() {
    const candidates = this._filtered();
    const overlay = this._openModal(`
      <div class="m-head"><h2>${esc(this.t("pickTitle"))}</h2>
        <button class="m-close" data-close><ha-icon icon="mdi:close"></ha-icon></button></div>
      <div class="m-body">
        <div class="pick-stage">
          <div class="pick-dice rolling" id="pk-dice"><ha-icon icon="mdi:dice-5-outline"></ha-icon></div>
          <div class="pick-roll" id="pk-roll">…</div>
          <div class="pick-sub" id="pk-sub"></div>
        </div>
      </div>
      <div class="m-foot">
        <button class="btn" id="pk-again"><ha-icon icon="mdi:dice-multiple-outline"></ha-icon> ${esc(this.t("pickAgain"))}</button>
        <button class="btn primary" id="pk-open" disabled>${esc(this.t("pickOpen"))}</button>
      </div>
    `);
    const $ = (s) => overlay.querySelector(s);
    let chosen = null;
    let timer = null;

    const roll = () => {
      if (timer) clearInterval(timer);
      chosen = null;
      $("#pk-open").disabled = true;
      $("#pk-sub").textContent = "";
      if (!candidates.length) {
        $("#pk-dice").classList.remove("rolling");
        $("#pk-roll").textContent = this.t("pickNone");
        return;
      }
      $("#pk-dice").classList.add("rolling");
      const start = Date.now();
      timer = setInterval(() => {
        const p = candidates[Math.floor(Math.random() * candidates.length)];
        $("#pk-roll").textContent = p.name;
        if (Date.now() - start > 1100) {
          clearInterval(timer);
          timer = null;
          chosen = p;
          $("#pk-dice").classList.remove("rolling");
          $("#pk-roll").textContent = p.name;
          const bits = [this._typeLabel(p.type)];
          if (p.price) bits.push("€".repeat(p.price));
          if (p.rating_avg != null) bits.push(`★ ${p.rating_avg}`);
          if (this._distLabel(p)) bits.push(this._distLabel(p));
          $("#pk-sub").textContent = `${this.t("pickResult")} ${bits.join(" · ")}`;
          $("#pk-open").disabled = false;
        }
      }, 70);
    };
    roll();
    $("#pk-again").addEventListener("click", roll);
    $("#pk-open").addEventListener("click", () => {
      if (!chosen) return;
      this._closeModal(overlay);
      this._select(chosen.id, { fly: true });
    });
    overlay.addEventListener("pl-modal-closed", () => { if (timer) clearInterval(timer); });
  }

  /* ---------------------------------------------------- select + bulk */
  _toggleSelectMode(force) {
    this._selectMode = force != null ? force : !this._selectMode;
    if (!this._selectMode) this._selection.clear();
    this._bulkArmed = false;
    const fab = this.shadowRoot.getElementById("fab-add");
    const fab2 = this.shadowRoot.getElementById("fab-pick");
    if (fab) fab.classList.toggle("hidden", this._selectMode);
    if (fab2) fab2.classList.toggle("hidden", this._selectMode);
    if (this._selectMode) { this._selected = null; this._hideInspector(); }
    this._renderList();
    this._renderSelbar();
  }

  _renderSelbar() {
    const el = this.shadowRoot.getElementById("selbar");
    if (!el) return;
    if (!this._selectMode) { el.classList.add("hidden"); return; }
    el.classList.remove("hidden");
    const n = this._selection.size;
    const listOpts = [`<option value="">${esc(this.t("bulkAddList"))}</option>`]
      .concat(((this._state && this._state.lists) || []).map((l) =>
        `<option value="${esc(l.id)}">${esc(l.name)}</option>`))
      .join("");
    el.innerHTML = `
      <span class="selcount">${esc(this.t("selectedCount", n))}</span>
      <button class="selbtn" id="sb-all" title="${esc(this.t("selAllTitle"))}"><ha-icon icon="mdi:select-all"></ha-icon></button>
      <select class="selsel" id="sb-list">${listOpts}</select>
      <button class="selbtn" id="sb-map-on" title="${esc(this.t("bulkMapOnTitle"))}"><ha-icon icon="mdi:map-marker-check-outline"></ha-icon></button>
      <button class="selbtn" id="sb-map-off" title="${esc(this.t("bulkMapOffTitle"))}"><ha-icon icon="mdi:map-marker-off-outline"></ha-icon></button>
      <button class="selbtn danger ${this._bulkArmed ? "armed" : ""}" id="sb-del">
        <ha-icon icon="mdi:delete-outline"></ha-icon>${this._bulkArmed ? " " + esc(this.t("bulkReallyDelete", n)) : ""}</button>
      <button class="selbtn" id="sb-close" title="${esc(this.t("close"))}"><ha-icon icon="mdi:close"></ha-icon></button>
    `;
    const $ = (s) => el.querySelector(s);
    $("#sb-close").addEventListener("click", () => this._toggleSelectMode(false));
    $("#sb-all").addEventListener("click", () => {
      for (const p of this._filtered()) this._selection.add(p.id);
      this._renderList();
      this._renderSelbar();
    });
    $("#sb-list").addEventListener("change", async (e) => {
      const lid = e.target.value;
      if (!lid) return;
      // Adding to a list must keep each place's existing memberships.
      const ids = [...this._selection];
      let count = 0;
      try {
        for (const pid of ids) {
          const p = this._place(pid);
          if (!p || (p.lists || []).includes(lid)) continue;
          await this._call("update_place", { place_id: pid, changes: { lists: [...(p.lists || []), lid] } });
          count++;
        }
        this._toast(this.t("bulkDone", count));
      } catch (err) {
        this._toast(this.t("errGeneric", err.message || err));
      }
    });
    $("#sb-map-on").addEventListener("click", () => this._bulkUpdate({ show_on_map: true }));
    $("#sb-map-off").addEventListener("click", () => this._bulkUpdate({ show_on_map: false }));
    $("#sb-del").addEventListener("click", () => this._bulkDelete());
  }

  async _bulkUpdate(changes) {
    const ids = [...this._selection];
    if (!ids.length) return;
    try {
      const res = await this._call("bulk_update", { place_ids: ids, changes });
      this._toast(this.t("bulkDone", res.count));
    } catch (e) {
      this._toast(this.t("errGeneric", e.message || e));
    }
  }

  async _bulkDelete() {
    const ids = [...this._selection];
    if (!ids.length) return;
    if (!this._bulkArmed) {
      this._bulkArmed = true;
      this._renderSelbar();
      setTimeout(() => { if (this._bulkArmed) { this._bulkArmed = false; this._renderSelbar(); } }, 3500);
      return;
    }
    this._bulkArmed = false;
    try {
      const res = await this._call("bulk_remove", { place_ids: ids });
      this._toast(this.t("bulkRemoved", res.count));
      this._toggleSelectMode(false);
    } catch (e) {
      this._toast(this.t("errGeneric", e.message || e));
    }
  }

  /* -------------------------------------------------------- modal/toast */
  _openModal(innerHtml) {
    const root = this.shadowRoot.getElementById("modal-root");
    const overlay = document.createElement("div");
    overlay.className = "overlay";
    overlay.innerHTML = `<div class="modal">${innerHtml}</div>`;
    root.appendChild(overlay);
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay || e.target.closest("[data-close]")) this._closeModal(overlay);
    });
    // Scroll containment: block background scrolling without touching
    // document.body (companion-app pull-to-refresh depends on it).
    const contain = (e) => {
      if (!e.target.closest(".m-body, textarea, select")) e.preventDefault();
    };
    overlay.addEventListener("touchmove", contain, { passive: false });
    overlay.addEventListener("wheel", contain, { passive: false });
    return overlay;
  }

  _closeModal(overlay) {
    if (overlay && overlay.parentNode) {
      overlay.dispatchEvent(new CustomEvent("pl-modal-closed"));
      overlay.parentNode.removeChild(overlay);
    }
  }

  _toast(message) {
    const root = this.shadowRoot.getElementById("toast-root");
    root.querySelectorAll(".toast").forEach((t) => t.remove());
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = message;
    root.appendChild(el);
    setTimeout(() => el.remove(), 3200);
  }
}

customElements.define("places-assistant-panel", PlacesAssistantPanel);
