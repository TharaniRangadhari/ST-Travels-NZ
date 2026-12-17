import "server-only";
import type { GeoPlace } from "@/lib/geo";
import { nzGeoPlace, type NzPlace } from "@/lib/nz";
import type { Airport, Place, RegionKey } from "@/lib/places";
import { all, get } from "../db";

// Site content: airports, destinations, places in Aotearoa and the featured lists.
// Loaded from data/catalog.json on first start (lib/server/db/seed.ts). Every table is small,
// and SQLite reads are local, so these are plain queries with no cache to go stale.

const AIRPORT_COLS = "code, city, country, hours_from_akl AS hoursFromAKL, region, lat, lon";

export function listAirports(): Airport[] {
  return all<Airport>(`SELECT ${AIRPORT_COLS} FROM airports ORDER BY region = 'nz' DESC, city`);
}

export function getAirport(code: string): Airport | undefined {
  return get<Airport>(`SELECT ${AIRPORT_COLS} FROM airports WHERE code = ?`, code.toUpperCase());
}

/** Accepts "Sydney (SYD)", "SYD" or "sydney". */
export function findAirport(input: string | undefined): Airport | undefined {
  if (!input) return undefined;
  const s = input.trim().toLowerCase();
  const code = /\(([a-z]{3})\)/.exec(s)?.[1] ?? (s.length === 3 ? s : undefined);
  if (code) {
    const byCode = getAirport(code);
    if (byCode) return byCode;
  }
  return get<Airport>(`SELECT ${AIRPORT_COLS} FROM airports WHERE lower(city) = ?`, s);
}

export function listDestinations(): Place[] {
  return all<Place>("SELECT name, country, kind, region, airport, blurb, photo, best_time AS bestTime FROM destinations ORDER BY position");
}

interface NzPlaceRow {
  name: string; region: string; island: NzPlace["island"]; blurb: string; image: string; imageAlt: string | null;
  author: string; license: string; file: string; airport: string; tags: string; kind: NzPlace["kind"]; lat: number | null; lon: number | null;
}

export function listNzPlaces(): NzPlace[] {
  return all<NzPlaceRow>(
    `SELECT name, region, island, blurb, image, image_alt AS imageAlt, credit_author AS author, credit_license AS license,
            credit_file AS file, airport, tags, kind, lat, lon FROM nz_places ORDER BY position`,
  ).map(({ author, license, file, imageAlt, tags, lat, lon, ...p }) => ({
    ...p,
    ...(lat !== null && lon !== null ? { lat, lon } : {}),
    ...(imageAlt ? { imageAlt } : {}),
    credit: { author, license, file },
    tags: JSON.parse(tags) as string[],
  }));
}

export interface FeaturedDestination { key: RegionKey; name: string; blurb: string; place: string; photo: string; search: string }

export function listFeaturedDestinations(): FeaturedDestination[] {
  return all<FeaturedDestination>("SELECT key, name, blurb, place, photo, search FROM featured_destinations ORDER BY position");
}

/** Popular domestic routes, with both airports. */
export function listFeaturedRoutes(): { from: Airport; to: Airport }[] {
  const airports = new Map(listAirports().map((a) => [a.code, a]));
  return all<{ from: string; to: string }>("SELECT from_code AS \"from\", to_code AS \"to\" FROM featured_routes ORDER BY position")
    .map((r) => ({ from: airports.get(r.from)!, to: airports.get(r.to)! }))
    .filter((r) => r.from && r.to);
}

// ---------- Places we already know (issue I-01) ----------

/** "Kaikōura " → "kaikoura": lower case, no macrons or accents, single spaces. */
const fold = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/\s+/g, " ").trim();

// ISO country codes from English names, built once from the runtime's own region names.
let countryCodes: Map<string, string> | undefined;
function countryCode(name: string): string {
  if (!countryCodes) {
    countryCodes = new Map([["usa", "US"], ["uk", "GB"]]);
    const names = new Intl.DisplayNames(["en"], { type: "region" });
    for (let a = 65; a <= 90; a++) {
      for (let b = 65; b <= 90; b++) {
        const code = String.fromCharCode(a, b);
        const label = names.of(code);
        if (label && label !== code) countryCodes.set(fold(label), code);
      }
    }
  }
  return countryCodes.get(fold(name)) ?? "";
}

// ---------- Which countries a piece of text is about (D-23) ----------

// Other names people use. "US" is left out: it is also the word "us".
const COUNTRY_ALIASES: Record<string, string> = {
  usa: "US", america: "US", "united states": "US", "the states": "US", hawaii: "US",
  uk: "GB", britain: "GB", "great britain": "GB", england: "GB", scotland: "GB", wales: "GB",
  holland: "NL", aotearoa: "NZ", nz: "NZ", "cook islands": "CK", bali: "ID",
};

let placeIndex: { pattern: RegExp; codes: Map<string, string> } | undefined;

/** Every place name we know (countries, airport towns, destinations, places in NZ), mapped to its country. */
function placeLexicon() {
  if (placeIndex) return placeIndex;
  countryCode("init");
  const codes = new Map<string, string>(countryCodes);
  codes.delete("us"); // see COUNTRY_ALIASES
  for (const [name, code] of Object.entries(COUNTRY_ALIASES)) codes.set(name, code);
  for (const a of listAirports()) {
    const code = countryCode(a.country);
    if (code) codes.set(fold(a.city), code);
  }
  for (const d of listDestinations()) {
    const code = countryCode(d.country) || codes.get(fold(d.country));
    if (code) codes.set(fold(d.name), code);
  }
  for (const p of listNzPlaces()) codes.set(fold(p.name), "NZ");
  // Longest names first, so "new zealand" wins over "zealand" and "papua new guinea" over "guinea".
  const names = [...codes.keys()].filter((n) => n.length >= 2).sort((a, b) => b.length - a.length);
  const escaped = names.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  placeIndex = { pattern: new RegExp(`(?<![a-z0-9])(?:${escaped.join("|")})(?![a-z0-9])`, "g"), codes };
  return placeIndex;
}

/** ISO codes of the countries a text names, directly or through a town in it: "Tokyo in April" → {JP}. */
export function countriesIn(text: string): Set<string> {
  const { pattern, codes } = placeLexicon();
  const found = new Set<string>();
  for (const m of fold(text).replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").matchAll(pattern)) {
    const code = codes.get(m[0]);
    if (code) found.add(code);
  }
  return found;
}

/**
 * A typed place we can answer from our own tables, so the search page doesn't wait for the
 * outside place-search service: the places in Aotearoa on the home page, then the towns and
 * cities we have airports for. Undefined when we don't know it (the page asks Photon as before).
 */
export function findCatalogPlace(query: string, scope: "world" | "nz" = "world"): GeoPlace | undefined {
  const q = fold(query);
  if (!q) return;
  const nz = listNzPlaces().find((p) => fold(p.name) === q);
  const fromNz = nz && nzGeoPlace(nz);
  if (fromNz) return fromNz;
  const airport = listAirports().find((a) => fold(a.city) === q);
  if (!airport) return;
  const cc = countryCode(airport.country);
  if (scope === "nz" && cc !== "NZ") return;
  return {
    id: `air:${airport.code}`,
    name: airport.city,
    kind: "City",
    area: airport.country === "USA" ? "United States" : airport.country,
    country: airport.country === "USA" ? "United States" : airport.country,
    countryCode: cc,
    lat: airport.lat,
    lon: airport.lon,
    code: airport.code,
  };
}
