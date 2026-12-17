import type { Metadata } from "next";
import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BookOpen, CalendarDays, Clock, ExternalLink, Info, MapPin, Plane, PlaneTakeoff, Sparkles } from "lucide-react";
import { TravelSearch, type SearchInitial } from "@/components/TravelSearch";
import { Badge } from "@/components/ui";
import { formatDate, formatNZD } from "@/lib/format";
import { AUCKLAND, estimateHours, geocodeFirst, knownAirportFor, searchGeo, wikiNearby, wikiSummary, within, type GeoPlace } from "@/lib/geo";
import { decodePlace, encodePlace, placeLabel } from "@/lib/geo-param";
import { formatDuration, regionFor, sampleFlights, type FlightEnd, type SampleFlight } from "@/lib/places";
import { findAirport, findCatalogPlace, getAirport, listDestinations } from "@/lib/server/repo/catalog";
import { regionTheme, unsplash } from "@/lib/theme";
import { quoteHref } from "@/lib/quote-link";

type Params = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.slice(0, 300);

export async function generateMetadata({ searchParams }: { searchParams: Promise<Params> }): Promise<Metadata> {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.slice(0, 60) : typeof sp.to === "string" ? sp.to.slice(0, 60) : "";
  // Results pages vary endlessly by query, so keep them out of search engines.
  return { title: q ? `${q}: places and flights` : "Search places and flights", robots: { index: false, follow: true } };
}

export default async function SearchPage({ searchParams }: { searchParams: Promise<Params> }) {
  const sp = await searchParams;
  const type = one(sp.type) === "flights" ? "flights" : "places";
  const initial: SearchInitial = {
    type,
    scope: one(sp.scope) === "nz" ? "nz" : "world",
    q: one(sp.q),
    geo: one(sp.geo),
    from: one(sp.from),
    fromGeo: one(sp.fromGeo),
    to: one(sp.to),
    toGeo: one(sp.toGeo),
    depart: one(sp.depart),
    ret: one(sp.ret),
    trip: one(sp.trip) === "oneway" ? "oneway" : "return",
    adults: Number(one(sp.adults) ?? 2) || 2,
    children: Number(one(sp.children) ?? 0) || 0,
  };

  return (
    <>
      <section className="relative z-10 bg-gradient-to-br from-peach-100 via-rosegold-100 to-crimson-100 px-4 pb-6 pt-5 sm:px-6">
        <div className="mx-auto max-w-5xl">
          <TravelSearch key={JSON.stringify(initial)} initial={initial} compact />
        </div>
      </section>
      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
        <Suspense key={JSON.stringify(initial)} fallback={<Loading type={type} />}>
          {type === "places" ? <PlaceResults initial={initial} /> : <FlightResults initial={initial} />}
        </Suspense>
      </div>
    </>
  );
}

// ---------- Places ----------

async function PlaceResults({ initial }: { initial: SearchInitial }) {
  const q = (initial.q ?? "").trim();
  const { depart, ret } = initial;
  if (!q) return <Empty title="Search for a country, town or place" body="Type anywhere in the world, for example Fiji, Queenstown, Kyoto or the Taj Mahal, and pick it from the list." />;

  // A place picked from the list arrives with its location; a typed name we already know comes
  // from our own tables; only an unknown name waits for the outside search service (I-01).
  const place = decodePlace(initial.geo) ?? findCatalogPlace(q, initial.scope) ?? (await geocodeFirst(q, "place", initial.scope));
  if (!place) {
    return (
      <Empty
        title={`We couldn't find “${q}”`}
        body="Check the spelling, or try a nearby town or the country. An ST advisor can also plan trips to places that aren't on the map search."
      />
    );
  }

  // The card is the page's main content, so it waits only for the Wikipedia summary, and at most
  // 1.5 s for it: a slow answer still fills the cache for the next visitor. Nearby sights and other
  // matches stream in below the card (PlaceExtras), so they never hold the page up (issue I-01).
  const wiki = await within(wikiSummary(place), 1500, undefined);
  const curated = listDestinations().find((p) => p.name.toLowerCase() === place.name.toLowerCase() || (place.kind === "Country" && p.kind === "Country" && p.country === place.name));
  const known = place.code ? getAirport(place.code) : knownAirportFor(place);
  const hours = known && known.code !== "AKL" ? known.hoursFromAKL : estimateHours(AUCKLAND, place);
  const region = known?.region ?? regionFor(place.countryCode, place.lat, place.lon);
  const theme = regionTheme(region);
  const photo = wiki?.image ?? (curated ? unsplash(curated.photo, 900, 600) : undefined);
  const inNz = place.countryCode === "NZ";

  const flightHref = () => {
    const p = new URLSearchParams({ type: "flights", from: "Auckland (AKL)", to: placeLabel(place), toGeo: encodePlace(place), trip: depart && !ret ? "oneway" : "return" });
    if (inNz) p.set("scope", "nz");
    if (depart) p.set("depart", depart);
    if (ret) p.set("ret", ret);
    return `/search?${p.toString()}`;
  };

  return (
    <>
      <p className="text-sm font-semibold text-ink-soft">
        {depart ? <>Your dates: {formatDate(depart)}{ret ? ` – ${formatDate(ret)}` : ""}</> : "Dates flexible"} · An ST advisor can plan this trip for you.
      </p>

      <article className="card mt-4 grid overflow-hidden md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className={`relative min-h-56 bg-gradient-to-br ${theme.gradient}`}>
          {/* The photo is the largest thing on screen, so it loads first rather than lazily. */}
          {photo ? (
            <Image src={photo} alt={place.name} fill loading="eager" fetchPriority="high" sizes="(min-width: 768px) 400px, 100vw" className="object-cover" />
          ) : (
            <theme.icon className="absolute inset-0 m-auto h-24 w-24 text-white/40" aria-hidden />
          )}
        </div>
        <div className="p-6">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-extrabold tracking-tight">{place.name}</h1>
            <Badge tone="ocean">{place.detail ?? place.kind}</Badge>
            {place.code && <Badge tone="sun">{place.code}</Badge>}
          </div>
          {place.kind !== "Country" && <p className="mt-0.5 flex items-center gap-1 text-sm text-muted"><MapPin className="h-3.5 w-3.5" aria-hidden />{place.area}</p>}

          <p className="mt-3 text-ink-soft">{wiki?.extract ?? curated?.blurb ?? `${place.name} is a ${place.kind.toLowerCase()} in ${place.country}. Ask an advisor for ideas on what to see and do.`}</p>
          {wiki && (
            <p className="mt-1 text-xs text-muted">
              <BookOpen className="mr-1 inline h-3 w-3" aria-hidden />
              From <a href={wiki.url} target="_blank" rel="noreferrer" className="underline">Wikipedia</a> (CC BY-SA)
            </p>
          )}

          <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm">
            {curated && (
              <div className="flex items-center gap-1.5"><CalendarDays className="h-4 w-4 text-orange-600" aria-hidden /><dt className="sr-only">Best time</dt><dd>Best time: <strong>{curated.bestTime}</strong></dd></div>
            )}
            {!(inNz && hours < 1.2) && (
              <div className="flex items-center gap-1.5">
                <Plane className="h-4 w-4 text-sky-700" aria-hidden /><dt className="sr-only">Flying time</dt>
                <dd>About <strong>{formatDuration(Math.round(hours * 60))}</strong> flying from Auckland{known ? ` to ${known.code}` : " (estimate)"}</dd>
              </div>
            )}
          </dl>

          <div className="mt-5 flex flex-wrap gap-2">
            <Link href={flightHref()} className="btn-primary">
              <PlaneTakeoff className="h-4 w-4" aria-hidden /> {depart ? "Find flights for these dates" : "Find flights"}
            </Link>
            <Link href={`/plan?q=${encodeURIComponent(`Trip to ${placeLabel(place)}`)}`} className="btn-secondary"><Sparkles className="h-4 w-4 text-violet-600" aria-hidden /> Plan with AI</Link>
            <Link href={quoteHref({ to: placeLabel(place), depart, ret })} className="btn-secondary">Get a quote</Link>
          </div>
          {!inNz && (
            <p className="mt-4 text-xs text-muted">
              Check entry requirements on <a href="https://www.safetravel.govt.nz" target="_blank" rel="noreferrer" className="underline">SafeTravel</a>; your advisor will confirm what applies to you.
            </p>
          )}
        </div>
      </article>

      <Suspense fallback={<ExtrasLoading />}>
        <PlaceExtras place={place} q={q} initial={initial} skipTitle={wiki?.title} />
      </Suspense>
    </>
  );
}

/** Things to see nearby and other places with the same name: streamed in after the main card. */
async function PlaceExtras({ place, q, initial, skipTitle }: { place: GeoPlace; q: string; initial: SearchInitial; skipTitle?: string }) {
  const { depart, ret } = initial;
  const [nearby, others] = await Promise.all([
    wikiNearby(place, skipTitle).catch(() => []),
    searchGeo(q, "place", 8, initial.scope).then((r) => r.results).catch(() => [] as GeoPlace[]),
  ]);
  const alternatives = others.filter((o) => o.id !== place.id && `${o.name}${o.area}` !== `${place.name}${place.area}`).slice(0, 4);
  const placeHref = (o: GeoPlace) => {
    const p = new URLSearchParams({ type: "places", q: o.name, geo: encodePlace(o) });
    if (initial.scope === "nz") p.set("scope", "nz");
    if (depart) p.set("depart", depart);
    if (ret) p.set("ret", ret);
    return `/search?${p.toString()}`;
  };

  return (
    <>
      {nearby.length > 0 && (
        <section className="mt-8">
          <h2 className="text-xl font-bold">{place.kind === "Country" || place.kind === "Region" ? `Places to see in ${place.name}` : `Things to see near ${place.name}`}</h2>
          <ul className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {nearby.map((n) => (
              <li key={n.title}>
                <a href={n.url} target="_blank" rel="noreferrer" className="card group block h-full overflow-hidden transition hover:-translate-y-0.5 hover:shadow-lg">
                  <div className="relative h-36 bg-canvas">
                    {n.image && <Image src={n.image} alt="" fill sizes="300px" className="object-cover transition group-hover:scale-105" />}
                  </div>
                  <div className="p-4">
                    <p className="flex items-start justify-between gap-2 font-semibold">{n.title}<ExternalLink className="mt-1 h-3.5 w-3.5 shrink-0 text-muted" aria-hidden /></p>
                    {n.description && <p className="mt-0.5 text-sm text-muted">{n.description}</p>}
                  </div>
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-muted">Photos and descriptions from Wikipedia and Wikimedia Commons (CC BY-SA). Places © OpenStreetMap contributors (ODbL).</p>
        </section>
      )}

      {alternatives.length > 0 && (
        <section className="mt-8">
          <h2 className="text-sm font-bold uppercase tracking-wide text-muted">Not the right {q}?</h2>
          <div className="mt-2 flex flex-wrap gap-2">
            {alternatives.map((o) => (
              <Link key={o.id} href={placeHref(o)} className="rounded-full bg-white px-3 py-1.5 text-sm font-medium text-ink-soft shadow-sm ring-1 ring-line hover:text-sky-700">
                {o.name} <span className="text-muted">· {o.kind === "Country" ? "Country" : o.area}</span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </>
  );
}

function ExtrasLoading() {
  return (
    <section className="mt-8" aria-busy="true">
      <p role="status" className="text-sm text-muted">Finding things to see nearby…</p>
      <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-hidden>
        {[0, 1, 2].map((i) => <div key={i} className="card h-52 animate-pulse bg-canvas motion-reduce:animate-none" />)}
      </div>
    </section>
  );
}

// ---------- Flights ----------

interface End extends FlightEnd { lat: number; lon: number; country: string; knownCode: boolean }

async function resolveEnd(label?: string, geo?: string, scope: "world" | "nz" = "world"): Promise<End | undefined> {
  const picked = decodePlace(geo);
  const a = !picked ? findAirport(label) : picked.code ? getAirport(picked.code) : undefined;
  if (a) return { code: a.code, city: a.city, region: a.region, lat: a.lat, lon: a.lon, country: a.country, knownCode: true };
  const p = picked ?? (label?.trim() ? await geocodeFirst(label.replace(/\s*\([A-Z]{3}\)\s*$/i, ""), "flight", scope) : undefined);
  if (!p) return;
  const k = knownAirportFor(p);
  if (k) return { code: k.code, city: k.city, region: k.region, lat: k.lat, lon: k.lon, country: k.country, knownCode: true };
  return { code: "", city: p.name, region: regionFor(p.countryCode, p.lat, p.lon), lat: p.lat, lon: p.lon, country: p.country, knownCode: false };
}

async function FlightResults({ initial }: { initial: SearchInitial }) {
  const [from, to] = await Promise.all([resolveEnd(initial.from, initial.fromGeo, initial.scope), resolveEnd(initial.to, initial.toGeo, initial.scope)]);
  if (!from || !to) {
    const missing = !from ? initial.from : initial.to;
    return <Empty title={missing ? `We couldn't find “${missing}”` : "Choose where you're flying from and to"} body="Type a city, town or airport anywhere in the world and pick it from the list. An advisor can also search any route for you." />;
  }
  if ((from.code && from.code === to.code) || estimateHours(from, to) < 0.85) {
    return <Empty title="These places are very close together" body="Pick a destination further away, or ask an advisor about ground transport." />;
  }

  // Our curated times from Auckland where we have them; otherwise an estimate from the distance.
  const curated = from.code === "AKL" && to.code ? getAirport(to.code) : to.code === "AKL" && from.code ? getAirport(from.code) : undefined;
  const hours = curated && curated.code !== "AKL" ? curated.hoursFromAKL : estimateHours(from, to);
  const pax = (initial.adults ?? 2) + (initial.children ?? 0);
  const isReturn = initial.trip !== "oneway";
  // Pair each outbound option with the same airline's return flight; a return fare is a little under two one-ways.
  const returns = sampleFlights(to, from, hours);
  const options = sampleFlights(from, to, hours)
    .map((out) => {
      const back = isReturn ? returns.find((r) => r.id === out.id) ?? returns.find((r) => r.airline === out.airline) ?? returns[0] : undefined;
      const fare = back ? Math.round((out.sampleFare + back.sampleFare) * 0.9) : out.sampleFare;
      return { out, back, fare };
    })
    .sort((a, b) => a.fare - b.fare);
  const theme = regionTheme(to.region === "nz" ? from.region : to.region);
  const unknown = [from, to].filter((e) => !e.knownCode);

  return (
    <>
      <div className={`relative overflow-clip rounded-3xl bg-gradient-to-br ${theme.gradient} p-6 text-white shadow-lg`}>
        <theme.icon className="pointer-events-none absolute -bottom-6 right-4 h-32 w-32 text-white/20" aria-hidden />
        <h1 className="relative text-2xl font-extrabold tracking-tight drop-shadow-sm sm:text-3xl">
          {from.city} <span aria-hidden>→</span><span className="sr-only">to</span> {to.city}
        </h1>
        <p className="relative mt-1 text-sm font-medium drop-shadow-sm">
          {isReturn ? "Return" : "One way"} · {pax} traveller{pax === 1 ? "" : "s"}
          {initial.depart && <> · {formatDate(initial.depart)}</>}
          {isReturn && initial.ret && <> – {formatDate(initial.ret)}</>}
          {" "}· about {formatDuration(Math.round(hours * 60))} flying{curated ? "" : " (estimate)"}
        </p>
      </div>

      <div role="note" className="mt-5 flex gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
        <Info className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
        <p>
          <strong>Sample fares, not live prices.</strong> These show the kind of options available on this route. Request one and an ST advisor will check live availability and send you a real quote with the airline&apos;s terms.
          {unknown.length > 0 && <> Your advisor will confirm the nearest airport to {unknown.map((e) => e.city).join(" and ")}.</>}
        </p>
      </div>

      <ul className="mt-5 space-y-4">
        {options.map(({ out, back, fare }, i) => (
          <li key={out.id} className="card flex flex-col gap-4 p-5 shadow-sm lg:flex-row lg:items-center">
            <div className="flex items-center gap-3 lg:w-44">
              <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br ${theme.gradient} text-white`}>
                <Plane className="h-5 w-5 -rotate-45" aria-hidden />
              </span>
              <p className="font-semibold">{out.airline}</p>
            </div>
            <div className="min-w-0 flex-1 space-y-3">
              <Leg label="Outbound" tone="sky" flight={out} from={from} to={to} date={initial.depart} />
              {back && <Leg label="Return" tone="orange" flight={back} from={to} to={from} date={initial.ret} />}
            </div>
            <div className="flex items-center justify-between gap-4 border-t border-line pt-4 lg:block lg:w-40 lg:border-0 lg:pt-0 lg:text-right">
              <div>
                {i === 0 && <Badge tone="brand">Lowest sample fare</Badge>}
                <p className="mt-1 text-xs text-muted">Sample fare from</p>
                <p className="text-2xl font-extrabold">{formatNZD(fare)}</p>
                <p className="text-xs text-muted">per adult, {back ? "return" : "one way"}</p>
              </div>
              <Link
                href={quoteHref({
                  to: `${to.city}, ${to.country}`,
                  depart: initial.depart,
                  ret: isReturn ? initial.ret : undefined,
                  adults: initial.adults,
                  children: initial.children,
                  notes: `Interested in ${out.airline} ${out.flightNo}, ${from.city} to ${to.city}${back ? ` (return ${back.flightNo})` : " (one way)"}. Sample fare from ${formatNZD(fare)} per adult.`,
                  source: "flights",
                })}
                className="btn-primary mt-2"
              >Request this <ArrowRight className="h-4 w-4" aria-hidden /></Link>
            </div>
          </li>
        ))}
      </ul>

      <p className="mt-6 text-center text-sm text-ink-soft">
        Not seeing what you want? <Link href={quoteHref({ to: `${to.city}, ${to.country}`, depart: initial.depart, ret: isReturn ? initial.ret : undefined, adults: initial.adults, children: initial.children, notes: `Please search flights from ${from.city} to ${to.city}.`, source: "flights" })} className="font-semibold text-sky-700 underline">Ask an advisor to search for you</Link>
      </p>
    </>
  );
}

function legDate(iso?: string) {
  if (!iso) return "Date to confirm";
  return new Intl.DateTimeFormat("en-NZ", { weekday: "short", day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" }).format(new Date(iso));
}

function Leg({ label, tone, flight, from, to, date }: { label: string; tone: "sky" | "orange"; flight: SampleFlight; from: End; to: End; date?: string }) {
  const chip = tone === "sky" ? "bg-sky-100 text-sky-800" : "bg-orange-100 text-orange-800";
  const EndCell = ({ e, right }: { e: End; right?: boolean }) => (
    <div className={`min-w-0 max-w-[40%] ${right ? "text-right" : ""}`}>
      <p className={`truncate font-bold ${e.code ? "text-lg" : "text-sm"}`}>{e.code || e.city}</p>
      <p className="truncate text-muted">{e.code ? e.city : e.country}</p>
    </div>
  );
  return (
    <div className="rounded-xl bg-canvas/70 p-3 ring-1 ring-line">
      <div className="mb-2 flex flex-wrap items-center gap-2 text-xs">
        <span className={`rounded-full px-2 py-0.5 font-bold ${chip}`}>{label}</span>
        <span className="font-medium text-ink-soft">{legDate(date)}</span>
        <span className="text-muted">· {flight.flightNo} · departs {flight.depart}</span>
      </div>
      <div className="flex items-center gap-4 text-sm">
        <EndCell e={from} />
        <div className="flex flex-1 flex-col items-center text-xs text-muted">
          <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" aria-hidden />{formatDuration(flight.durationMins)}</span>
          <span className={`my-1 h-px w-full bg-gradient-to-r ${tone === "sky" ? "from-sky-300 via-teal-300 to-emerald-300" : "from-orange-300 via-rose-300 to-violet-300"}`} aria-hidden />
          <span className={flight.stops === "Direct" ? "font-semibold text-teal-700" : ""}>{flight.stops}</span>
        </div>
        <EndCell e={to} right />
      </div>
    </div>
  );
}

// ---------- Shared ----------

function Loading({ type }: { type: "places" | "flights" }) {
  return (
    <div aria-busy="true" aria-live="polite">
      <p className="text-sm font-semibold text-ink-soft">{type === "places" ? "Looking up this place…" : "Finding sample flights…"}</p>
      <div className="card mt-4 grid animate-pulse overflow-hidden md:grid-cols-[2fr_3fr]">
        <div className="h-56 bg-sky-100" />
        <div className="space-y-3 p-6">
          <div className="h-7 w-1/2 rounded bg-canvas" />
          <div className="h-4 w-full rounded bg-canvas" />
          <div className="h-4 w-5/6 rounded bg-canvas" />
          <div className="h-10 w-40 rounded-full bg-canvas" />
        </div>
      </div>
    </div>
  );
}

function Empty({ title, body }: { title: string; body: string }) {
  return (
    <div className="card mx-auto max-w-xl p-10 text-center">
      <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-orange-400 to-rose-500 text-white">
        <MapPin className="h-7 w-7" aria-hidden />
      </span>
      <h1 className="mt-4 text-xl font-bold">{title}</h1>
      <p className="mt-2 text-ink-soft">{body}</p>
      <Link href="/enquiry" className="btn-primary mt-5">Ask an advisor</Link>
    </div>
  );
}
