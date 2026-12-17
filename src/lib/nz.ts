// A place in Aotearoa New Zealand on the home page. The places live in the database
// (lib/server/repo/catalog.ts). Photos: Wikimedia Commons, credited on the page.

import type { GeoPlace } from "@/lib/geo";
import { encodePlace } from "@/lib/geo-param";

export interface NzPlace {
  name: string;
  region: string;
  island: "North Island" | "South Island";
  blurb: string;
  image: string;
  imageAlt?: string; // when the photo shows a spot near the place rather than the place itself
  /** Wikimedia Commons author and licence. CC BY and CC BY-SA photos must be credited where shown. */
  credit: { author: string; license: string; file: string };
  airport: string; // nearest airport code in lib/places
  tags: string[];
  /** What kind of place it is, and where (WGS84), so links can skip the place-search lookup. */
  kind: "City" | "Town" | "Region" | "Nature" | "Place";
  lat?: number;
  lon?: number;
}

type Located = Pick<NzPlace, "name" | "region" | "kind" | "lat" | "lon">;

/** The place as the search page sees it, when its coordinates are known. */
export function nzGeoPlace(p: Located): GeoPlace | undefined {
  if (p.lat === undefined || p.lon === undefined) return;
  return {
    // "Kaikōura" → "nz:kaikoura": drop macrons and other accents, then dash the rest.
    id: `nz:${p.name.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-")}`,
    name: p.name,
    kind: p.kind,
    area: `${p.region}, New Zealand`,
    country: "New Zealand",
    countryCode: "NZ",
    lat: p.lat,
    lon: p.lon,
  };
}

/**
 * The search page link for a place in Aotearoa. With coordinates it carries the place itself
 * (like a pick from the search list), so the page doesn't have to look the name up first.
 */
export function nzPlaceHref(p: Located): string {
  const params = new URLSearchParams({ type: "places", scope: "nz", q: p.name });
  const place = nzGeoPlace(p);
  if (place) params.set("geo", encodePlace(place));
  return `/search?${params}`;
}
