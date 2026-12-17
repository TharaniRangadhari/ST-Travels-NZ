// Place types and the sample flight generator. The airports and destinations themselves live in
// the database (lib/server/repo/catalog.ts). Flight options are samples, not live fares.

export type RegionKey = "australia" | "pacific" | "india" | "usa" | "asia" | "europe" | "americas" | "mideast" | "africa";

const REGION_BY_COUNTRY: Record<string, RegionKey | "nz"> = {
  NZ: "nz", AU: "australia",
  FJ: "pacific", CK: "pacific", WS: "pacific", AS: "pacific", TO: "pacific", NC: "pacific", VU: "pacific", PF: "pacific", NU: "pacific", KI: "pacific", TV: "pacific", SB: "pacific", PG: "pacific", NR: "pacific", FM: "pacific", MH: "pacific", PW: "pacific", GU: "pacific", MP: "pacific", WF: "pacific", TK: "pacific",
  IN: "india", LK: "india", NP: "india", BD: "india", PK: "india", MV: "india", BT: "india",
  US: "usa", CA: "usa",
  AE: "mideast", QA: "mideast", SA: "mideast", OM: "mideast", BH: "mideast", KW: "mideast", JO: "mideast", IL: "mideast", TR: "mideast", IR: "mideast", IQ: "mideast", LB: "mideast", EG: "mideast",
};

/** Which part of the world a country is in, for sample airlines and stopovers. */
export function regionFor(countryCode: string, lat: number, lon: number): RegionKey | "nz" {
  const r = REGION_BY_COUNTRY[countryCode.toUpperCase()];
  if (r) return r;
  if (lon < -30) return lat < 15 ? "americas" : "usa";
  if (lon < 60 && lat < 35 && lat > -40 && lon > -20) return "africa";
  if (lon < 45 && lat >= 35) return "europe";
  if (lon >= 60 && lat > -12) return "asia";
  if (lon > 140 || lon < -150) return "pacific";
  return "asia";
}

export interface Airport {
  code: string;
  city: string;
  country: string;
  hoursFromAKL: number; // rough non-stop or typical flying time, for sample results
  region: RegionKey | "nz";
  lat: number;
  lon: number;
}

export function airportLabel(a: Airport) {
  return `${a.city} (${a.code})`;
}

export interface Place {
  name: string;
  country: string;
  kind: "City" | "Country" | "Region" | "Place";
  region: RegionKey;
  airport: string; // nearest airport code
  blurb: string;
  photo: string; // Unsplash photo id
  bestTime: string;
}

export interface SampleFlight {
  id: string;
  airline: string;
  flightNo: string;
  depart: string; // local time at origin
  durationMins: number;
  stops: string;
  sampleFare: number; // per adult, NZD, indicative only
}

const airlinesByRegion: Record<string, { name: string; code: string }[]> = {
  nz: [{ name: "Air New Zealand", code: "NZ" }, { name: "Jetstar", code: "JQ" }],
  australia: [{ name: "Air New Zealand", code: "NZ" }, { name: "Qantas", code: "QF" }, { name: "Jetstar", code: "JQ" }],
  pacific: [{ name: "Air New Zealand", code: "NZ" }, { name: "Fiji Airways", code: "FJ" }],
  india: [{ name: "Singapore Airlines", code: "SQ" }, { name: "Air India", code: "AI" }, { name: "Malaysia Airlines", code: "MH" }],
  asia: [{ name: "Singapore Airlines", code: "SQ" }, { name: "Air New Zealand", code: "NZ" }, { name: "Cathay Pacific", code: "CX" }],
  usa: [{ name: "Air New Zealand", code: "NZ" }, { name: "United", code: "UA" }, { name: "Qantas", code: "QF" }],
  europe: [{ name: "Emirates", code: "EK" }, { name: "Qatar Airways", code: "QR" }, { name: "Singapore Airlines", code: "SQ" }],
  mideast: [{ name: "Emirates", code: "EK" }, { name: "Qatar Airways", code: "QR" }],
  africa: [{ name: "Emirates", code: "EK" }, { name: "Qatar Airways", code: "QR" }, { name: "Singapore Airlines", code: "SQ" }],
  americas: [{ name: "LATAM", code: "LA" }, { name: "Air New Zealand", code: "NZ" }, { name: "Qantas", code: "QF" }],
};

const VIA: Partial<Record<RegionKey | "nz", string>> = { india: "Singapore", europe: "Dubai", mideast: "Dubai", africa: "Dubai", americas: "Santiago", asia: "Singapore", usa: "Los Angeles" };

/** One end of a sample journey: a known airport, or any place found by search. */
export interface FlightEnd { code: string; city: string; region: RegionKey | "nz" }

// Main domestic airports: direct flights to and from these; regional-to-regional trips connect through one.
const NZ_HUBS = new Set(["AKL", "WLG", "CHC"]);
const NZ_JETSTAR = new Set(["AKL", "WLG", "CHC", "ZQN", "DUD", "NSN"]);

/** Sample domestic options: Air New Zealand through the day, plus Jetstar on main routes. */
function domesticFlights(from: FlightEnd & { lat?: number }, to: FlightEnd & { lat?: number }, hours: number, seed: number): SampleFlight[] {
  const direct = NZ_HUBS.has(from.code) || NZ_HUBS.has(to.code) || (from.code === "ZQN" && to.code === "AKL");
  const bothNorth = (from.lat ?? -38) > -41.6 && (to.lat ?? -38) > -41.6;
  const via = bothNorth ? "Auckland" : "Wellington";
  const options = [
    { name: "Air New Zealand", code: "NZ", depart: "07:00" },
    { name: "Air New Zealand", code: "NZ", depart: "12:30" },
    { name: "Air New Zealand", code: "NZ", depart: "17:45" },
  ];
  if (NZ_JETSTAR.has(from.code) && NZ_JETSTAR.has(to.code)) options.push({ name: "Jetstar", code: "JQ", depart: "09:15" });
  return options.map((a, i) => {
    const mins = Math.round(Math.max(hours, 0.6) * 60) + (direct ? 0 : 75 + i * 20);
    const peak = a.depart === "07:00" || a.depart === "17:45";
    const fare = Math.round((70 + hours * 95 + ((seed * (i + 3)) % 60)) * (a.code === "JQ" ? 0.8 : peak ? 1.2 : 1) * (direct ? 1 : 1.35));
    return {
      id: `${a.code}${i}`,
      airline: a.name,
      flightNo: `${a.code} ${String(((seed * (i + 7)) % 800) + (a.code === "JQ" ? 200 : 5000)).slice(0, 4)}`,
      depart: a.depart,
      durationMins: mins,
      stops: direct ? "Direct" : `1 stop via ${via}`,
      sampleFare: fare,
    };
  }).sort((x, y) => x.sampleFare - y.sampleFare);
}

/** Deterministic sample results so the prototype looks the same every time. */
export function sampleFlights(from: FlightEnd & { lat?: number }, to: FlightEnd & { lat?: number }, hours: number): SampleFlight[] {
  const far = from.region === "nz" ? to : from;
  const baseHours = Math.max(hours, 0.8);
  const list = airlinesByRegion[far.region] ?? airlinesByRegion.nz;
  // Position-weighted so AKL→RAR and RAR→AKL get different times and flight numbers.
  const seed = ((from.code || from.city) + (to.code || to.city)).split("").reduce((n, c, i) => n + c.charCodeAt(0) * (i + 1), 0);
  if (from.region === "nz" && to.region === "nz") return domesticFlights(from, to, hours, seed);
  const departs = ["06:45", "09:30", "13:15", "19:40", "22:05"];
  return list.map((a, i) => {
    // Short hops are direct; long hauls are direct only on the first airline or nearby regions.
    const nearby = far.region === "australia" || far.region === "pacific" || far.region === "nz";
    const direct = baseHours < 13 && ((i === 0 && !!far.code) || (nearby && baseHours < 6));
    const mins = Math.round(baseHours * 60) + (direct ? 0 : 120 + i * 45);
    const fare = Math.round((120 + baseHours * 85 + ((seed * (i + 3)) % 140)) * (direct ? 1.1 : 0.92));
    return {
      id: `${a.code}${i}`,
      airline: a.name,
      flightNo: `${a.code} ${String(((seed * (i + 7)) % 900) + 100)}`,
      depart: departs[(seed + i * 2) % departs.length],
      durationMins: mins,
      stops: direct ? "Direct" : `1 stop${VIA[far.region] && VIA[far.region] !== to.city && VIA[far.region] !== from.city ? ` via ${VIA[far.region]}` : ""}`,
      sampleFare: fare,
    };
  }).sort((x, y) => x.sampleFare - y.sampleFare);
}

export function formatDuration(mins: number) {
  return `${Math.floor(mins / 60)}h ${String(mins % 60).padStart(2, "0")}m`;
}
