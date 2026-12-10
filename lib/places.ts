// Search data for the UI prototype. Flight options are samples, not live fares.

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

export const airports: Airport[] = [
  { code: "AKL", city: "Auckland", country: "New Zealand", hoursFromAKL: 0, region: "nz", lat: -37.008, lon: 174.785 },
  { code: "WLG", city: "Wellington", country: "New Zealand", hoursFromAKL: 1, region: "nz", lat: -41.327, lon: 174.805 },
  { code: "CHC", city: "Christchurch", country: "New Zealand", hoursFromAKL: 1.3, region: "nz", lat: -43.489, lon: 172.532 },
  { code: "ZQN", city: "Queenstown", country: "New Zealand", hoursFromAKL: 1.8, region: "nz", lat: -45.021, lon: 168.739 },
  { code: "DUD", city: "Dunedin", country: "New Zealand", hoursFromAKL: 1.8, region: "nz", lat: -45.928, lon: 170.198 },
  { code: "NSN", city: "Nelson", country: "New Zealand", hoursFromAKL: 1.2, region: "nz", lat: -41.298, lon: 173.221 },
  { code: "NPE", city: "Napier", country: "New Zealand", hoursFromAKL: 1, region: "nz", lat: -39.466, lon: 176.87 },
  { code: "ROT", city: "Rotorua", country: "New Zealand", hoursFromAKL: 0.8, region: "nz", lat: -38.109, lon: 176.317 },
  { code: "TRG", city: "Tauranga", country: "New Zealand", hoursFromAKL: 0.7, region: "nz", lat: -37.672, lon: 176.196 },
  { code: "NPL", city: "New Plymouth", country: "New Zealand", hoursFromAKL: 0.9, region: "nz", lat: -39.009, lon: 174.179 },
  { code: "PMR", city: "Palmerston North", country: "New Zealand", hoursFromAKL: 1, region: "nz", lat: -40.321, lon: 175.617 },
  { code: "KKE", city: "Kerikeri", country: "New Zealand", hoursFromAKL: 0.8, region: "nz", lat: -35.262, lon: 173.912 },
  { code: "WRE", city: "Whangārei", country: "New Zealand", hoursFromAKL: 0.7, region: "nz", lat: -35.768, lon: 174.365 },
  { code: "GIS", city: "Gisborne", country: "New Zealand", hoursFromAKL: 1, region: "nz", lat: -38.663, lon: 177.978 },
  { code: "TUO", city: "Taupō", country: "New Zealand", hoursFromAKL: 0.8, region: "nz", lat: -38.74, lon: 176.084 },
  { code: "BHE", city: "Blenheim", country: "New Zealand", hoursFromAKL: 1.3, region: "nz", lat: -41.518, lon: 173.87 },
  { code: "HKK", city: "Hokitika", country: "New Zealand", hoursFromAKL: 1.7, region: "nz", lat: -42.714, lon: 170.985 },
  { code: "IVC", city: "Invercargill", country: "New Zealand", hoursFromAKL: 1.8, region: "nz", lat: -46.412, lon: 168.313 },
  { code: "SYD", city: "Sydney", country: "Australia", hoursFromAKL: 3.3, region: "australia", lat: -33.946, lon: 151.177 },
  { code: "MEL", city: "Melbourne", country: "Australia", hoursFromAKL: 3.8, region: "australia", lat: -37.669, lon: 144.841 },
  { code: "BNE", city: "Brisbane", country: "Australia", hoursFromAKL: 3.3, region: "australia", lat: -27.384, lon: 153.117 },
  { code: "OOL", city: "Gold Coast", country: "Australia", hoursFromAKL: 3.4, region: "australia", lat: -28.164, lon: 153.505 },
  { code: "PER", city: "Perth", country: "Australia", hoursFromAKL: 7, region: "australia", lat: -31.94, lon: 115.967 },
  { code: "NAN", city: "Nadi", country: "Fiji", hoursFromAKL: 3, region: "pacific", lat: -17.755, lon: 177.443 },
  { code: "RAR", city: "Rarotonga", country: "Cook Islands", hoursFromAKL: 3.8, region: "pacific", lat: -21.203, lon: -159.806 },
  { code: "APW", city: "Apia", country: "Samoa", hoursFromAKL: 3.8, region: "pacific", lat: -13.83, lon: -172.008 },
  { code: "TBU", city: "Nukuʻalofa", country: "Tonga", hoursFromAKL: 2.8, region: "pacific", lat: -21.241, lon: -175.15 },
  { code: "HNL", city: "Honolulu", country: "USA", hoursFromAKL: 8.8, region: "usa", lat: 21.319, lon: -157.922 },
  { code: "BOM", city: "Mumbai", country: "India", hoursFromAKL: 17, region: "india", lat: 19.089, lon: 72.868 },
  { code: "DEL", city: "Delhi", country: "India", hoursFromAKL: 16.5, region: "india", lat: 28.556, lon: 77.1 },
  { code: "MAA", city: "Chennai", country: "India", hoursFromAKL: 16, region: "india", lat: 12.994, lon: 80.171 },
  { code: "SIN", city: "Singapore", country: "Singapore", hoursFromAKL: 10.5, region: "asia", lat: 1.364, lon: 103.991 },
  { code: "HND", city: "Tokyo", country: "Japan", hoursFromAKL: 11, region: "asia", lat: 35.549, lon: 139.78 },
  { code: "PVG", city: "Shanghai", country: "China", hoursFromAKL: 12, region: "asia", lat: 31.143, lon: 121.805 },
  { code: "BKK", city: "Bangkok", country: "Thailand", hoursFromAKL: 11.5, region: "asia", lat: 13.69, lon: 100.75 },
  { code: "LAX", city: "Los Angeles", country: "USA", hoursFromAKL: 12, region: "usa", lat: 33.942, lon: -118.408 },
  { code: "SFO", city: "San Francisco", country: "USA", hoursFromAKL: 12, region: "usa", lat: 37.619, lon: -122.375 },
  { code: "JFK", city: "New York", country: "USA", hoursFromAKL: 17.5, region: "usa", lat: 40.641, lon: -73.778 },
  { code: "LHR", city: "London", country: "United Kingdom", hoursFromAKL: 24, region: "europe", lat: 51.47, lon: -0.454 },
  { code: "CDG", city: "Paris", country: "France", hoursFromAKL: 25, region: "europe", lat: 49.01, lon: 2.548 },
];

export function airportLabel(a: Airport) {
  return `${a.city} (${a.code})`;
}

/** Accepts "Sydney (SYD)", "SYD" or "sydney". */
export function findAirport(input: string | undefined): Airport | undefined {
  if (!input) return undefined;
  const s = input.trim().toLowerCase();
  const code = /\(([a-z]{3})\)/.exec(s)?.[1] ?? (s.length === 3 ? s : undefined);
  return airports.find((a) => (code && a.code.toLowerCase() === code) || a.city.toLowerCase() === s);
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

export const places: Place[] = [
  { name: "Sydney", country: "Australia", kind: "City", region: "australia", airport: "SYD", blurb: "Harbour ferries, Bondi beach and the Blue Mountains a train ride away.", photo: "1506973035872-a4ec16b8e8d9", bestTime: "Sep – Nov, Mar – May" },
  { name: "Gold Coast", country: "Australia", kind: "City", region: "australia", airport: "OOL", blurb: "Theme parks, surf beaches and rainforest hinterland. A family favourite.", photo: "1523482580672-f109ba8cb9be", bestTime: "Apr – Oct" },
  { name: "Australia", country: "Australia", kind: "Country", region: "australia", airport: "SYD", blurb: "Beaches, cities and outback, just across the ditch.", photo: "1506973035872-a4ec16b8e8d9", bestTime: "All year" },
  { name: "Rarotonga", country: "Cook Islands", kind: "Place", region: "pacific", airport: "RAR", blurb: "Lagoon snorkelling, island nights and NZ dollars.", photo: "1507525428034-b723cf961d3e", bestTime: "May – Oct" },
  { name: "Fiji", country: "Fiji", kind: "Country", region: "pacific", airport: "NAN", blurb: "Kids' clubs, island resorts and warm water all year.", photo: "1507525428034-b723cf961d3e", bestTime: "May – Oct" },
  { name: "Samoa", country: "Samoa", kind: "Country", region: "pacific", airport: "APW", blurb: "Waterfalls, beach fale and family connections.", photo: "1507525428034-b723cf961d3e", bestTime: "May – Oct" },
  { name: "Mumbai", country: "India", kind: "City", region: "india", airport: "BOM", blurb: "Family visits, weddings and the buzz of India's biggest city.", photo: "1564507592333-c60657eea523", bestTime: "Nov – Feb" },
  { name: "Agra (Taj Mahal)", country: "India", kind: "Place", region: "india", airport: "DEL", blurb: "See the Taj Mahal at sunrise, a few hours from Delhi.", photo: "1524492412937-b28074a5d7da", bestTime: "Oct – Mar" },
  { name: "India", country: "India", kind: "Country", region: "india", airport: "DEL", blurb: "Weddings, festivals and long visits home.", photo: "1564507592333-c60657eea523", bestTime: "Oct – Mar" },
  { name: "Singapore", country: "Singapore", kind: "City", region: "asia", airport: "SIN", blurb: "The classic stopover: hawker food, gardens and Sentosa.", photo: "1540959733332-eab4deabeeaf", bestTime: "Feb – Apr" },
  { name: "Tokyo", country: "Japan", kind: "City", region: "asia", airport: "HND", blurb: "Neon streets, theme parks and the bullet train.", photo: "1540959733332-eab4deabeeaf", bestTime: "Mar – May, Oct – Nov" },
  { name: "Kyoto", country: "Japan", kind: "City", region: "asia", airport: "HND", blurb: "Temples, gardens and old streets. Stunning in cherry blossom season.", photo: "1493976040374-85c8e12f0c0e", bestTime: "Mar – May, Oct – Nov" },
  { name: "Japan", country: "Japan", kind: "Country", region: "asia", airport: "HND", blurb: "Snow, cities and cherry blossom.", photo: "1493976040374-85c8e12f0c0e", bestTime: "Mar – May, Oct – Nov" },
  { name: "Los Angeles", country: "USA", kind: "City", region: "usa", airport: "LAX", blurb: "Disneyland, Hollywood and family on the west coast.", photo: "1534190760961-74e8c1c5c3da", bestTime: "Mar – May, Sep – Nov" },
  { name: "San Francisco", country: "USA", kind: "City", region: "usa", airport: "SFO", blurb: "The Golden Gate, cable cars and the start of a California road trip.", photo: "1501594907352-04cda38ebc29", bestTime: "Sep – Nov" },
  { name: "USA", country: "USA", kind: "Country", region: "usa", airport: "LAX", blurb: "Road trips, theme parks and big cities.", photo: "1501594907352-04cda38ebc29", bestTime: "All year" },
  { name: "London", country: "United Kingdom", kind: "City", region: "europe", airport: "LHR", blurb: "The big OE base: museums, markets and easy trips into Europe.", photo: "1513635269975-59663e0ac1ad", bestTime: "May – Sep" },
  { name: "Paris", country: "France", kind: "City", region: "europe", airport: "CDG", blurb: "Bridges, cafés and the Eiffel Tower.", photo: "1499856871958-5b9627545d1a", bestTime: "Apr – Jun, Sep – Oct" },
  { name: "Europe", country: "Europe", kind: "Region", region: "europe", airport: "LHR", blurb: "River cruises, rail passes and family reunions.", photo: "1499856871958-5b9627545d1a", bestTime: "May – Sep" },
];

export function searchPlaces(q: string): Place[] {
  const s = q.trim().toLowerCase();
  if (!s) return [];
  const regionAliases: Record<string, RegionKey> = { pacific: "pacific", islands: "pacific", asia: "asia", europe: "europe", america: "usa", usa: "usa" };
  const region = Object.entries(regionAliases).find(([alias]) => s.includes(alias))?.[1];
  return places.filter(
    (p) => p.name.toLowerCase().includes(s) || p.country.toLowerCase().includes(s) || s.includes(p.name.toLowerCase()) || (region && p.region === region),
  );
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
