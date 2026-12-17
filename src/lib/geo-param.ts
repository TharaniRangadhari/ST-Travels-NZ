// Carries a place picked from the search dropdown through the URL, so the results page can show
// exactly that place (e.g. Queenstown, New Zealand rather than Queenstown, Singapore).
// Shared by the browser and the server; no network calls here.
import type { GeoKind, GeoPlace } from "@/lib/geo";

const KINDS: GeoKind[] = ["Country", "Region", "City", "Town", "Village", "Island", "Suburb", "Airport", "Attraction", "Nature", "Place"];

export function placeLabel(p: Pick<GeoPlace, "name" | "area" | "kind" | "code">) {
  const base = p.kind === "Country" ? p.name : `${p.name}, ${p.area.split(", ").pop()}`;
  return p.code ? `${base} (${p.code})` : base;
}

export function encodePlace(p: GeoPlace) {
  return [p.lat.toFixed(4), p.lon.toFixed(4), p.countryCode, p.kind, p.code ?? "", p.name, p.area, p.detail ?? "", p.id].map((s) => String(s).replace(/~/g, "-")).join("~");
}

export function decodePlace(s: string | undefined): GeoPlace | undefined {
  if (!s) return;
  const [lat, lon, countryCode, kind, code, name, area, detail, id] = s.split("~");
  const la = Number(lat), lo = Number(lon);
  if (!name || !Number.isFinite(la) || !Number.isFinite(lo) || Math.abs(la) > 90 || Math.abs(lo) > 180) return;
  return {
    id: (id || `${la},${lo}`).slice(0, 40),
    name: name.slice(0, 120),
    area: (area ?? "").slice(0, 200),
    country: (area ?? "").split(", ").pop() || name,
    countryCode: /^[A-Z]{2}$/.test(countryCode) ? countryCode : "",
    kind: KINDS.includes(kind as GeoKind) ? (kind as GeoKind) : "Place",
    code: /^[A-Z]{3}$/.test(code) ? code : undefined,
    detail: detail ? detail.slice(0, 60) : undefined,
    lat: la,
    lon: lo,
  };
}
