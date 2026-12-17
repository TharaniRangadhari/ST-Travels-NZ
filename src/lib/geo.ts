// Online place search for any country, town, place or airport in the world.
// Server-side only: the API routes and server pages call these, so the browser never talks to
// the search services directly and every answer is cached here.
//
// Services used (free, no key, allowed for this kind of low-volume use):
//   - Photon (photon.komoot.io), OpenStreetMap search built for type-ahead: the main engine
//   - Open-Meteo geocoding: backup if Photon is down (towns and cities only)
//   - Wikipedia: a short description, a photo and nearby sights for the results page
// Data © OpenStreetMap contributors (ODbL) and Wikipedia (CC BY-SA); the UI shows both credits.

import type { Airport } from "@/lib/places";
import { listAirports } from "@/lib/server/repo/catalog";

export type GeoKind = "Country" | "Region" | "City" | "Town" | "Village" | "Island" | "Suburb" | "Airport" | "Attraction" | "Nature" | "Place";

export interface GeoPlace {
  id: string;
  name: string;
  kind: GeoKind;
  detail?: string; // e.g. "Tomb", "Beach"
  area: string; // "Otago, New Zealand"
  country: string;
  countryCode: string; // ISO 3166-1 alpha-2, upper case
  lat: number;
  lon: number;
  code?: string; // IATA code, only when we know it
}

export type SearchMode = "place" | "flight";
export type SearchScope = "world" | "nz";

// Mainland New Zealand and nearby islands (Stewart Island, Great Barrier). minLon,minLat,maxLon,maxLat
const NZ_BBOX = "166.0,-47.6,178.9,-34.1";

const UA = "TSTripHub/0.1 (travel agency prototype)";
const TIMEOUT_MS = 4000;

// ---------- Small in-memory cache ----------

const CACHE_TTL = 1000 * 60 * 60 * 6; // 6 hours
const CACHE_MAX = 500;
const cache = new Map<string, { at: number; value: unknown }>();

// Requests already on their way, so two visitors (or a page and its streamed sections) asking
// for the same place share one call to the outside service instead of making two.
const pending = new Map<string, Promise<unknown>>();

async function cached<T>(key: string, load: () => Promise<T>): Promise<T> {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_TTL) return hit.value as T;
  const inFlight = pending.get(key);
  if (inFlight) return inFlight as Promise<T>;
  const request = load()
    .then((value) => {
      if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value!);
      cache.set(key, { at: Date.now(), value });
      return value;
    })
    .finally(() => pending.delete(key)); // failures aren't cached: the next request tries again
  pending.set(key, request);
  return request;
}

/** Resolves to `fallback` if `work` takes longer than `ms`; the work carries on and fills the cache. */
export function within<T>(work: Promise<T>, ms: number, fallback: T): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<T>((resolve) => { timer = setTimeout(() => resolve(fallback), ms); });
  return Promise.race([work.catch(() => fallback), late]).finally(() => clearTimeout(timer));
}

async function getJson(url: string) {
  const res = await fetch(url, { headers: { "User-Agent": UA, Accept: "application/json" }, signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!res.ok) throw new Error(`${new URL(url).host} returned ${res.status}`);
  return res.json();
}

// ---------- Search ----------

interface PhotonFeature {
  properties: {
    osm_type: string; osm_id: number; osm_key: string; osm_value: string; type?: string;
    name?: string; city?: string; county?: string; state?: string; country?: string; countrycode?: string;
  };
  geometry: { coordinates: [number, number] };
}

const SKIP_KEYS = new Set(["highway", "building", "shop", "office", "craft", "landuse", "railway", "power", "man_made", "emergency", "barrier", "public_transport"]);
// Not places people travel to.
const SKIP_VALUES = new Set(["school", "kindergarten", "college", "university", "hospital", "clinic", "doctors", "dentist", "pharmacy", "police", "fire_station", "post_office", "bank", "atm", "fuel", "parking", "toilets", "farmyard", "scrub", "quarry", "industrial", "commercial", "retail", "residential", "stadium", "sports_centre", "pitch", "bus_stop"]);
const NATURE = new Set(["beach", "peak", "volcano", "bay", "glacier", "waterfall", "cave_entrance", "water", "cape", "valley", "wood", "reef", "spring", "lake"]);

const pretty = (s: string) => s.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());

function kindOf(key: string, value: string, type?: string): { kind: GeoKind; detail?: string } {
  if (key === "aeroway") return { kind: "Airport" };
  if (key === "place" || key === "boundary") {
    if (value === "country" || type === "country") return { kind: "Country" };
    if (["state", "region", "province", "county", "district"].includes(value) || type === "state") return { kind: "Region" };
    if (value === "city") return { kind: "City" };
    if (value === "town" || value === "municipality") return { kind: "Town" };
    if (["village", "hamlet", "locality"].includes(value)) return { kind: "Village" };
    if (["island", "islet", "archipelago"].includes(value)) return { kind: "Island" };
    if (["suburb", "neighbourhood", "quarter", "borough"].includes(value)) return { kind: "Suburb" };
    return { kind: type === "city" ? "City" : "Region" };
  }
  if (key === "natural" || NATURE.has(value)) return { kind: "Nature", detail: pretty(value) };
  if (["tourism", "historic", "leisure", "amenity", "building", "heritage"].includes(key)) return { kind: "Attraction", detail: pretty(value) };
  return { kind: "Place", detail: pretty(value) };
}

function fromPhoton(f: PhotonFeature): GeoPlace | undefined {
  const p = f.properties;
  if (!p.name || !p.country || SKIP_KEYS.has(p.osm_key) || SKIP_VALUES.has(p.osm_value)) return;
  const { kind, detail } = kindOf(p.osm_key, p.osm_value, p.type);
  const areaParts = kind === "Country" ? [] : [p.city !== p.name ? p.city : undefined, p.state !== p.name ? p.state : undefined, p.country];
  return {
    id: `${p.osm_type}${p.osm_id}`,
    name: p.name,
    kind,
    detail,
    area: areaParts.filter(Boolean).join(", ") || p.country,
    country: p.country,
    countryCode: (p.countrycode ?? "").toUpperCase(),
    lat: f.geometry.coordinates[1],
    lon: f.geometry.coordinates[0],
  };
}

async function photon(q: string, mode: SearchMode, scope: SearchScope): Promise<GeoPlace[]> {
  const u = new URL("https://photon.komoot.io/api/");
  u.searchParams.set("q", q);
  u.searchParams.set("limit", "15");
  u.searchParams.set("lang", "en");
  // A light bias towards New Zealand, so "Queenstown" means ours first, without hiding Paris, France.
  u.searchParams.set("lat", "-36.85");
  u.searchParams.set("lon", "174.76");
  u.searchParams.set("zoom", "4");
  u.searchParams.set("location_bias_scale", "0.1");
  if (scope === "nz") u.searchParams.set("bbox", NZ_BBOX);
  if (mode === "flight") {
    for (const t of ["place:city", "place:town", "place:island", "aeroway:aerodrome"]) u.searchParams.append("osm_tag", t);
  }
  const json = (await getJson(u.toString())) as { features: PhotonFeature[] };
  let list = json.features.map(fromPhoton).filter((x): x is GeoPlace => !!x);
  // Small airstrips aren't useful for booking flights.
  if (mode === "flight") list = list.filter((p) => p.kind !== "Airport" || /airport|international/i.test(p.name));
  return list;
}

interface MeteoResult { id: number; name: string; latitude: number; longitude: number; feature_code: string; country_code: string; country?: string; admin1?: string }

async function openMeteo(q: string): Promise<GeoPlace[]> {
  const json = (await getJson(`https://geocoding-api.open-meteo.com/v1/search?count=10&language=en&name=${encodeURIComponent(q)}`)) as { results?: MeteoResult[] };
  return (json.results ?? []).map((r) => ({
    id: `M${r.id}`,
    name: r.name,
    kind: r.feature_code === "PCLI" ? "Country" : r.feature_code.startsWith("ADM") ? "Region" : r.feature_code.startsWith("PPLA") || r.feature_code === "PPLC" ? "City" : "Town",
    area: [r.admin1 !== r.name ? r.admin1 : undefined, r.country].filter(Boolean).join(", "),
    country: r.country ?? r.country_code,
    countryCode: r.country_code.toUpperCase(),
    lat: r.latitude,
    lon: r.longitude,
  }));
}

/** Attach IATA codes we know, so "Sydney" shows as Sydney (SYD). */
function withKnownCode(p: GeoPlace): GeoPlace {
  const a = knownAirportFor(p);
  return a ? { ...p, code: a.code } : p;
}

export function knownAirportFor(p: Pick<GeoPlace, "name" | "kind" | "lat" | "lon">): Airport | undefined {
  if (!["City", "Town", "Airport", "Island", "Region"].includes(p.kind)) return;
  // Within ~40 km of one of our airports, matched by name or by being the airport itself.
  return listAirports().find((a) => distanceKm(a, p) < 40 && (p.kind === "Airport" || p.name.toLowerCase().includes(a.city.toLowerCase()) || a.city.toLowerCase().includes(p.name.toLowerCase())));
}

const KIND_RANK: Record<GeoKind, number> = { Country: 0, City: 1, Region: 2, Island: 2, Town: 3, Airport: 3, Attraction: 4, Nature: 4, Village: 5, Suburb: 6, Place: 7 };

/** Search for places matching what the user typed. Returns at most `limit`, best first. */
export async function searchGeo(query: string, mode: SearchMode = "place", limit = 8, scope: SearchScope = "world"): Promise<{ results: GeoPlace[]; source: string }> {
  const q = query.trim().replace(/\s+/g, " ").slice(0, 100);
  if (q.length < 2) return { results: [], source: "none" };
  return cached(`${scope}:${mode}:${q.toLowerCase()}`, async () => {
    let source = "photon";
    let list: GeoPlace[];
    try {
      list = await photon(q, mode, scope);
    } catch {
      source = "open-meteo";
      list = await openMeteo(q).catch(() => []);
    }
    if (scope === "nz") list = list.filter((p) => p.countryCode === "NZ");
    // Remove duplicates (OSM often has both a city point and its boundary) and keep the better kind.
    const seen = new Map<string, GeoPlace>();
    for (const p of list) {
      const key = `${p.name}|${p.area}`.toLowerCase();
      const prev = seen.get(key);
      if (!prev || KIND_RANK[p.kind] < KIND_RANK[prev.kind]) seen.set(key, p);
    }
    // Countries, cities, regions, islands and towns first; the engine's order is kept within each group.
    const major = (p: GeoPlace) => (KIND_RANK[p.kind] <= 3 && p.kind !== "Airport" ? 0 : 1);
    const results = [...seen.values()].sort((a, b) => major(a) - major(b)).map(withKnownCode);
    return { results, source: results.length ? source : "none" };
  }).then((r) => ({ ...r, results: r.results.slice(0, limit) })); // cache the full list; trim per caller
}

const fold = (s: string) => s.trim().toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");

// How long to wait for Photon before also asking Open-Meteo (I-06). Photon usually answers in
// well under a second but can take 3–8 s on a bad day; Open-Meteo usually answers in about 0.2 s.
export const HEDGE_MS = 1200;

/** Open-Meteo's best exact-name match (towns and cities from GeoNames), or undefined. */
function meteoExact(query: string, scope: SearchScope): Promise<GeoPlace | undefined> {
  const q = query.trim().replace(/\s+/g, " ").slice(0, 100);
  return cached(`meteo:${scope}:${q.toLowerCase()}`, () => openMeteo(q)).then((list) => {
    const exact = list.filter((p) => fold(p.name) === fold(q) && (scope !== "nz" || p.countryCode === "NZ"));
    const best = exact.sort((a, b) => KIND_RANK[a.kind] - KIND_RANK[b.kind])[0];
    return best && withKnownCode(best);
  });
}

/**
 * Best single match for free text the user didn't pick from the list. Asks Photon first; if it
 * has not answered after HEDGE_MS, Open-Meteo is asked too, and an exact-name match from it is
 * used straight away. Photon carries on and fills the cache for later visits and for the
 * "Not the right …?" list.
 */
export async function geocodeFirst(query: string, mode: SearchMode = "place", scope: SearchScope = "world"): Promise<GeoPlace | undefined> {
  const main = bestFromPhoton(query, mode, scope);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const hedge = new Promise<void>((r) => { timer = setTimeout(r, HEDGE_MS); })
    .then(() => meteoExact(query, scope))
    .catch(() => undefined)
    .then((p) => p ?? main);
  return Promise.race([main, hedge]).finally(() => clearTimeout(timer));
}

async function bestFromPhoton(query: string, mode: SearchMode, scope: SearchScope): Promise<GeoPlace | undefined> {
  const { results } = await searchGeo(query, mode, 8, scope).catch(() => ({ results: [] as GeoPlace[] }));
  const q = query.trim().toLowerCase();
  // OpenStreetMap often names islands without "Isle of" ("Skye"), so look that up as an island too.
  const bare = /^(?:the )?(?:isle|island) of (.+)$/.exec(q)?.[1];
  if (bare) {
    const island = (await searchGeo(bare, mode, 8, scope).catch(() => ({ results: [] as GeoPlace[] }))).results
      .find((p) => p.kind === "Island" && p.name.toLowerCase() === bare);
    if (island) return island;
  }
  // Among results named exactly as typed, prefer the most travel-worthy kind
  // (a town over a mountain of the same name); otherwise keep the engine's order.
  const exactMatches = results.slice(0, 5).filter((p) => p.name.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "") === q);
  return exactMatches.sort((x, y) => KIND_RANK[x.kind] - KIND_RANK[y.kind])[0] ?? results[0];
}

// ---------- Distance and flying time ----------

export function distanceKm(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const r = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lon - a.lon) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/** Rough flying time in hours: cruise speed plus time for take-off and landing. An estimate, not a schedule. */
export function estimateHours(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  return Math.max(0.8, distanceKm(a, b) / 830 + 0.5);
}

export const AUCKLAND = { lat: -37.008, lon: 174.785 };

// ---------- Wikipedia: description, photo and things to see ----------

export interface WikiPage { title: string; extract?: string; description?: string; image?: string; url: string; lat?: number; lon?: number }

interface WikiApiPage {
  pageid: number; title: string; index?: number; extract?: string; description?: string;
  thumbnail?: { source: string }; pageprops?: { disambiguation?: string }; coordinates?: { lat: number; lon: number }[];
}

const WIKI = "https://en.wikipedia.org/w/api.php?format=json&formatversion=2&origin=*";
const pageUrl = (title: string) => `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, "_"))}`;

function toWiki(p: WikiApiPage): WikiPage {
  return { title: p.title, extract: p.extract, description: p.description, image: p.thumbnail?.source, url: pageUrl(p.title), lat: p.coordinates?.[0]?.lat, lon: p.coordinates?.[0]?.lon };
}

/** The Wikipedia article about a place, chosen by name and closeness to its coordinates. */
export function wikiSummary(place: GeoPlace): Promise<WikiPage | undefined> {
  return cached(`wiki:${place.id}:${place.name}`, async () => {
    const search = place.kind === "Country" ? place.name : `${place.name} ${place.kind === "Region" ? place.country : place.area}`;
    const url =
      `${WIKI}&action=query&generator=search&gsrlimit=5&gsrsearch=${encodeURIComponent(search)}` +
      `&prop=extracts|pageimages|description|pageprops|coordinates&exintro=1&explaintext=1&exsentences=3&piprop=thumbnail&pithumbsize=900&ppprop=disambiguation`;
    const json = (await getJson(url).catch(() => null)) as { query?: { pages: WikiApiPage[] } } | null;
    const pages = (json?.query?.pages ?? []).filter((p) => !p.pageprops?.disambiguation).sort((a, b) => (a.index ?? 0) - (b.index ?? 0));
    const name = place.name.toLowerCase();
    // Prefer an article whose title starts with the name and, where it has coordinates, is close by.
    const near = (p: WikiApiPage) => !p.coordinates || place.kind === "Country" || place.kind === "Region" || distanceKm(p.coordinates[0], place) < 60;
    const best = pages.find((p) => p.title.toLowerCase().startsWith(name) && near(p)) ?? pages.find((p) => p.title.toLowerCase().includes(name) && near(p));
    return best ? toWiki(best) : undefined;
  });
}

/** Sights with a Wikipedia article and photo near a place (or across a country). */
export function wikiNearby(place: GeoPlace, skipTitle?: string): Promise<WikiPage[]> {
  return cached(`near:${place.id}`, async () => {
    const props = `&prop=pageimages|description|coordinates&piprop=thumbnail&pithumbsize=500`;
    const wide = place.kind === "Country" || place.kind === "Region";
    const url = wide
      ? `${WIKI}&action=query&generator=search&gsrlimit=20&gsrsearch=${encodeURIComponent(`tourist attractions in ${place.name}`)}${props}`
      : `${WIKI}&action=query&generator=geosearch&ggslimit=40&ggsradius=10000&ggscoord=${place.lat}|${place.lon}${props}`;
    const json = (await getJson(url).catch(() => null)) as { query?: { pages: WikiApiPage[] } } | null;
    const skip = /^(list of|tourism in|outline of|history of|geography of)|\b(school|college|station|suburb|electorate|district council|street|road)\b/i;
    return (json?.query?.pages ?? [])
      .filter((p) => p.thumbnail && p.title !== skipTitle && p.title !== place.name && !skip.test(p.title) && !skip.test(p.description ?? ""))
      .sort((a, b) => (a.index ?? 0) - (b.index ?? 0))
      .slice(0, 6)
      .map(toWiki);
  });
}

/**
 * Fetches the featured places once so the first visitors after a deploy or restart don't wait
 * for the outside services (issue I-01). Runs in the background at start-up in production;
 * failures are ignored (the page fetches on demand as before). Gentle on the free services:
 * one request at a time.
 */
export async function warmPlaces(places: GeoPlace[], searches: string[]): Promise<number> {
  let warmed = 0;
  for (const place of places) {
    await wikiSummary(place).then((w) => wikiNearby(place, w?.title)).then(() => warmed++, () => undefined);
  }
  for (const q of searches) {
    const place = await geocodeFirst(q).catch(() => undefined);
    if (place) await wikiSummary(place).then(() => warmed++, () => undefined);
  }
  return warmed;
}
