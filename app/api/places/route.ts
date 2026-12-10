import type { NextRequest } from "next/server";
import { searchGeo, type SearchMode, type SearchScope } from "@/lib/geo";

// GET /api/places?q=queens            → countries, towns, places and sights matching the text
// GET /api/places?q=syd&mode=flight   → cities, towns, islands and airports (for flight search)
// GET /api/places?q=roto&scope=nz      → New Zealand only (home page, domestic flights)
// Proxies an OpenStreetMap search service so results are cached on our server and the
// visitor's browser doesn't contact third parties while typing.
export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get("q") ?? "").trim();
  const mode: SearchMode = request.nextUrl.searchParams.get("mode") === "flight" ? "flight" : "place";

  const scope: SearchScope = request.nextUrl.searchParams.get("scope") === "nz" ? "nz" : "world";
  if (q.length < 2) return Response.json({ results: [], source: "none" });
  if (q.length > 100) return Response.json({ error: "Search text must be 100 characters or fewer." }, { status: 400 });

  try {
    const started = performance.now();
    const data = await searchGeo(q, mode, 8, scope);
    return Response.json(
      { ...data, ms: Math.round((performance.now() - started) * 10) / 10 },
      { headers: { "Cache-Control": "public, max-age=3600" } },
    );
  } catch {
    return Response.json({ results: [], source: "none", error: "Place search is unavailable right now." }, { status: 502 });
  }
}
