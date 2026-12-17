import { afterEach, describe, expect, it, vi } from "vitest";
import { AUCKLAND, HEDGE_MS, distanceKm, estimateHours, geocodeFirst, searchGeo, within } from "@/lib/geo";
import { nzPlaceHref } from "@/lib/nz";
import { decodePlace, encodePlace, placeLabel } from "@/lib/geo-param";

// Builds a Photon feature; only the fields lib/geo reads.
const feature = (name: string, key: string, value: string, extra: Record<string, unknown> = {}, [lon, lat] = [151.21, -33.87]) => ({
  properties: { osm_type: "N", osm_id: Math.floor(Math.random() * 1e9), osm_key: key, osm_value: value, name, country: "Australia", countrycode: "au", state: "New South Wales", ...extra },
  geometry: { coordinates: [lon, lat] },
});

function mockFetch(handler: (url: string) => unknown | Promise<unknown>) {
  const fn = vi.fn(async (input: string | URL) => {
    const body = await handler(String(input));
    return new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" } });
  });
  vi.stubGlobal("fetch", fn);
  return fn;
}

afterEach(() => vi.unstubAllGlobals());

describe("place search", () => {
  it("parses, de-duplicates, ranks and attaches known airport codes", async () => {
    mockFetch(() => ({
      features: [
        feature("Sydney Opera House", "tourism", "attraction"),
        feature("Sydney", "boundary", "administrative", { type: "city" }),
        feature("Sydney", "place", "city"),
        feature("Sydney Hospital", "amenity", "hospital"), // skipped: not a travel place
      ],
    }));
    const { results, source } = await searchGeo("sydney test 1");
    expect(source).toBe("photon");
    expect(results.map((r) => r.name)).toEqual(["Sydney", "Sydney Opera House"]);
    expect(results[0].kind).toBe("City");
    expect(results[0].code).toBe("SYD");
    expect(results[0].countryCode).toBe("AU");
  });

  it("does not call the network for one letter, and caches repeat searches", async () => {
    const fetch = mockFetch(() => ({ features: [feature("Sydney", "place", "city")] }));
    expect((await searchGeo("s")).results).toEqual([]);
    await searchGeo("sydney test 2");
    await searchGeo("  Sydney   TEST 2 ");
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("falls back to Open-Meteo when Photon fails", async () => {
    mockFetch((url) => {
      if (url.includes("photon")) throw new Error("down");
      return { results: [{ id: 1, name: "Nadi", latitude: -17.8, longitude: 177.4, feature_code: "PPLA2", country_code: "fj", country: "Fiji", admin1: "Western" }] };
    });
    const { results, source } = await searchGeo("nadi test 3");
    expect(source).toBe("open-meteo");
    expect(results[0]).toMatchObject({ name: "Nadi", kind: "City", area: "Western, Fiji", countryCode: "FJ" });
  });

  it("returns nothing, not an error, when every service fails", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 503 })));
    expect(await searchGeo("anywhere test 4")).toEqual({ results: [], source: "none" });
  });

  it("keeps only New Zealand results in NZ scope", async () => {
    const fetch = mockFetch(() => ({
      features: [
        feature("Queenstown", "place", "town", { country: "Singapore", countrycode: "sg", state: undefined }),
        feature("Queenstown", "place", "town", { country: "New Zealand", countrycode: "nz", state: "Otago" }, [168.66, -45.03]),
      ],
    }));
    const { results } = await searchGeo("queenstown test 5", "place", 8, "nz");
    expect(results).toHaveLength(1);
    expect(results[0].area).toBe("Otago, New Zealand");
    expect(String(fetch.mock.calls[0][0])).toContain("bbox=");
  });

  it("prefers a town over a mountain of the same name", async () => {
    mockFetch(() => ({ features: [feature("Ruapehu", "natural", "volcano"), feature("Ruapehu", "place", "town")] }));
    expect((await geocodeFirst("Ruapehu"))?.kind).toBe("Town");
  });
});

describe("distances", () => {
  it("measures great-circle distance and estimates flying time", () => {
    const sydney = { lat: -33.95, lon: 151.18 };
    expect(distanceKm(AUCKLAND, sydney)).toBeGreaterThan(2100);
    expect(distanceKm(AUCKLAND, sydney)).toBeLessThan(2200);
    expect(estimateHours(AUCKLAND, sydney)).toBeCloseTo(3.1, 0);
    expect(estimateHours(AUCKLAND, AUCKLAND)).toBe(0.8);
  });
});

describe("place in the URL", () => {
  const place = { id: "N1", name: "Queenstown", kind: "Town" as const, area: "Otago, New Zealand", country: "New Zealand", countryCode: "NZ", lat: -45.0312, lon: 168.6626, code: "ZQN" };

  it("round-trips", () => {
    expect(decodePlace(encodePlace(place))).toEqual({ ...place, detail: undefined });
    expect(placeLabel(place)).toBe("Queenstown, New Zealand (ZQN)");
  });

  it("rejects or cleans tampered values", () => {
    expect(decodePlace("999~0~NZ~Town~~X~Y~~1")).toBeUndefined();
    expect(decodePlace("1~1~nz~Evil~abcd~Name~Area~~1")).toMatchObject({ countryCode: "", kind: "Place", code: undefined });
    expect(decodePlace(undefined)).toBeUndefined();
  });
});

describe("slow place services (issue I-01)", () => {
  it("shares one outside request between overlapping searches for the same place", async () => {
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    const fetchMock = mockFetch(async () => {
      await gate;
      return { features: [feature("Kaikōura", "place", "town", { country: "New Zealand", countrycode: "nz" }, [173.68, -42.4])] };
    });
    const both = Promise.all([searchGeo("Overlap Town"), searchGeo("Overlap Town")]);
    release();
    const [a, b] = await both;
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(a.results[0]?.name).toBe(b.results[0]?.name);
  });

  it("caps the wait and lets slow work finish in the background", async () => {
    vi.useFakeTimers();
    try {
      let finish!: (v: string) => void;
      const slow = new Promise<string>((r) => (finish = r));
      const capped = within(slow, 1500, "fallback");
      await vi.advanceTimersByTimeAsync(1500);
      await expect(capped).resolves.toBe("fallback");
      finish("late"); // still resolves, for the cache
      await expect(slow).resolves.toBe("late");
      await expect(within(Promise.resolve("fast"), 1500, "fallback")).resolves.toBe("fast");
      await expect(within(Promise.reject(new Error("down")), 1500, "fallback")).resolves.toBe("fallback");
    } finally {
      vi.useRealTimers();
    }
  });

  it("links home page places with their location, so no lookup is needed", () => {
    const href = nzPlaceHref({ name: "Kaikōura", region: "Canterbury", kind: "Town", lat: -42.4008, lon: 173.6814 });
    const params = new URL(href, "http://x").searchParams;
    expect(params.get("q")).toBe("Kaikōura");
    expect(params.get("scope")).toBe("nz");
    const place = decodePlace(params.get("geo") ?? undefined);
    expect(place).toMatchObject({ name: "Kaikōura", kind: "Town", countryCode: "NZ", area: "Canterbury, New Zealand", lat: -42.4008, lon: 173.6814 });
    // Without coordinates it falls back to a plain name search.
    expect(nzPlaceHref({ name: "Somewhere", region: "Otago", kind: "Place" })).not.toContain("geo=");
  });
});

describe("slow first search for places we don't hold (issue I-06)", () => {
  const wanaka = { results: [{ id: 2, name: "Wānaka", latitude: -44.7, longitude: 169.13, feature_code: "PPL", country_code: "nz", country: "New Zealand", admin1: "Otago" }] };
  const photonWanaka = { features: [feature("Wānaka", "place", "town", { country: "New Zealand", countrycode: "nz", state: "Otago" }, [169.13, -44.7])] };

  it("uses Photon when it answers in time, without asking Open-Meteo", async () => {
    const fetchMock = mockFetch((url) => (url.includes("photon") ? photonWanaka : wanaka));
    const place = await geocodeFirst("Wanaka fast", "place", "nz").catch(() => undefined);
    // "Wanaka fast" is not an exact name, so this checks the route taken, not the match.
    expect(place).toBeDefined();
    expect(fetchMock.mock.calls.every(([u]) => String(u).includes("photon"))).toBe(true);
  });

  it("answers from Open-Meteo after HEDGE_MS when Photon is slow, matching without accents", async () => {
    vi.useFakeTimers();
    try {
      mockFetch((url) => (url.includes("photon") ? new Promise((r) => setTimeout(() => r(photonWanaka), 8000)) : wanaka));
      const result = geocodeFirst("Wanaka", "place", "nz");
      await vi.advanceTimersByTimeAsync(HEDGE_MS + 10);
      await expect(result).resolves.toMatchObject({ name: "Wānaka", countryCode: "NZ", id: "M2" });
      await vi.advanceTimersByTimeAsync(8000); // Photon still finishes, for the cache
    } finally {
      vi.useRealTimers();
    }
  });

  it("waits for Photon when Open-Meteo has no exact match, or only one outside NZ in NZ scope", async () => {
    vi.useFakeTimers();
    try {
      mockFetch((url) => (url.includes("photon") ? new Promise((r) => setTimeout(() => r(photonWanaka), 3000)) : { results: [{ ...wanaka.results[0], country_code: "us", country: "United States" }] }));
      const result = geocodeFirst("Wanaka", "place", "nz");
      await vi.advanceTimersByTimeAsync(3010);
      await expect(result).resolves.toMatchObject({ name: "Wānaka", id: expect.stringMatching(/^N/) });
    } finally {
      vi.useRealTimers();
    }
  });
});
