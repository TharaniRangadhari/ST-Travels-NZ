"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeftRight, CalendarDays, MapPin, Plane, Search } from "lucide-react";
import { PlaceSearchBox } from "@/components/PlaceSearchBox";
import type { GeoPlace } from "@/lib/geo";
import { decodePlace, encodePlace, placeLabel } from "@/lib/geo-param";

type Tab = "places" | "flights";

export interface SearchInitial {
  type?: Tab;
  scope?: "world" | "nz"; // "nz": New Zealand places and domestic flights only
  q?: string;
  geo?: string; // the place picked from the dropdown, encoded
  from?: string;
  fromGeo?: string;
  toGeo?: string;
  to?: string;
  depart?: string;
  ret?: string;
  trip?: "return" | "oneway";
  adults?: number;
  children?: number;
}

const COPY = {
  nz: {
    placesTab: "Places in NZ",
    flightsTab: "Domestic flights",
    question: "Where in Aotearoa do you want to go?",
    placeholder: "Any NZ town or place, e.g. Queenstown, Rotorua, Milford Sound",
    chips: ["Queenstown", "Rotorua", "Bay of Islands", "Milford Sound", "Wellington"],
    to: "Any NZ town or airport",
  },
  world: {
    placesTab: "Places to visit",
    flightsTab: "Flights",
    question: "Where do you want to go?",
    placeholder: "Any country, town or place, e.g. Fiji, Kyoto, Taj Mahal",
    chips: ["Rarotonga", "Gold Coast", "Japan", "Mumbai", "Paris"],
    to: "Any city, town or airport",
  },
};

export function TravelSearch({ initial = {}, compact = false }: { initial?: SearchInitial; compact?: boolean }) {
  const router = useRouter();
  const scope = initial.scope ?? "world";
  const copy = COPY[scope];
  const [tab, setTab] = useState<Tab>(initial.type ?? "places");
  const [q, setQ] = useState(initial.q ?? "");
  const [qPlace, setQPlace] = useState<GeoPlace | undefined>(() => decodePlace(initial.geo));
  const [from, setFrom] = useState(initial.from ?? "Auckland (AKL)");
  const [fromPlace, setFromPlace] = useState<GeoPlace | undefined>(() => decodePlace(initial.fromGeo));
  const [to, setTo] = useState(initial.to ?? "");
  const [toPlace, setToPlace] = useState<GeoPlace | undefined>(() => decodePlace(initial.toGeo));
  const [depart, setDepart] = useState(initial.depart ?? "");
  const [ret, setRet] = useState(initial.ret ?? "");
  const [trip, setTrip] = useState<"return" | "oneway">(initial.trip ?? "return");
  const [adults, setAdults] = useState(initial.adults ?? 2);
  const [children, setChildren] = useState(initial.children ?? 0);
  const [flexible, setFlexible] = useState(false);
  const [error, setError] = useState("");
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Pacific/Auckland" }); // yyyy-mm-dd

  function searchPlaces(e: React.FormEvent) {
    e.preventDefault();
    if (!q.trim()) return setError("Type a country, town or place.");
    if (!flexible && !depart) return setError("Choose when you'd like to go, or tick “Not sure yet”.");
    if (!flexible && depart < today) return setError("The start date is in the past.");
    if (!flexible && ret && ret < depart) return setError("The return date is before the start date.");
    setError("");
    const p = new URLSearchParams({ type: "places", q: q.trim() });
    if (scope === "nz") p.set("scope", "nz");
    if (qPlace) p.set("geo", encodePlace(qPlace));
    if (!flexible) {
      p.set("depart", depart);
      if (ret) p.set("ret", ret);
    }
    router.push(`/search?${p.toString()}`);
  }

  function searchFlights(e: React.FormEvent) {
    e.preventDefault();
    if (!from.trim() || !to.trim()) return setError("Choose where you're flying from and to.");
    if (from.trim() === to.trim()) return setError("Departure and destination can't be the same.");
    if (trip === "return" && depart && ret && ret < depart) return setError("Return date is before the departure date.");
    setError("");
    const p = new URLSearchParams({ type: "flights", from, to, trip, adults: String(adults), children: String(children) });
    if (scope === "nz") p.set("scope", "nz");
    if (fromPlace) p.set("fromGeo", encodePlace(fromPlace));
    if (toPlace) p.set("toGeo", encodePlace(toPlace));
    if (depart) p.set("depart", depart);
    if (trip === "return" && ret) p.set("ret", ret);
    router.push(`/search?${p.toString()}`);
  }

  const tabBtn = (t: Tab, label: string, Icon: typeof MapPin) => (
    <button
      type="button"
      role="tab"
      aria-selected={tab === t}
      onClick={() => { setTab(t); setError(""); }}
      className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${
        tab === t ? "bg-gradient-to-r from-orange-500 to-rose-600 text-white shadow-md shadow-rose-500/30" : "text-ink-soft hover:bg-canvas"
      }`}
    >
      <Icon className="h-4 w-4" aria-hidden /> {label}
    </button>
  );

  return (
    <div className={`card w-full min-w-0 text-ink shadow-2xl shadow-sky-950/30 ${compact ? "p-4" : "p-5 sm:p-6"}`}>
      <div role="tablist" aria-label="Search type" className="mb-4 flex gap-2">
        {tabBtn("places", copy.placesTab, MapPin)}
        {tabBtn("flights", copy.flightsTab, Plane)}
      </div>

      {tab === "places" ? (
        <form onSubmit={searchPlaces} role="tabpanel" className="space-y-3">
          <label htmlFor="q" className="label">{copy.question}</label>
          <PlaceSearchBox
            id="q"
            scope={scope}
            icon={MapPin}
            inputClass="py-3"
            placeholder={copy.placeholder}
            value={q}
            onChange={(v) => { setQ(v); setQPlace(undefined); setError(""); }}
            onPick={(p) => { setQ(p.name); setQPlace(p); setError(""); }}
          />
          {!compact && !q && (
            <div className="flex flex-wrap gap-2">
              {copy.chips.map((s) => (
                <button key={s} type="button" onClick={() => { setQ(s); setQPlace(undefined); setError(""); }} className="rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-800 ring-1 ring-sky-200 hover:bg-sky-100">
                  {s}
                </button>
              ))}
            </div>
          )}

          {q.trim() && (
            <fieldset className="rounded-xl bg-gradient-to-br from-amber-50 to-rose-50 p-3 ring-1 ring-amber-200">
              <legend className="sr-only">Travel dates</legend>
              <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-ink">
                <CalendarDays className="h-4 w-4 text-orange-600" aria-hidden /> When are you travelling to {qPlace ? placeLabel(qPlace) : q.trim()}?
              </p>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="p-depart" className="label">Going</label>
                  <input id="p-depart" type="date" min={today} className="input" value={depart} disabled={flexible} onChange={(e) => setDepart(e.target.value)} />
                </div>
                <div>
                  <label htmlFor="p-ret" className="label">Coming back</label>
                  <input id="p-ret" type="date" min={depart || today} className="input" value={ret} disabled={flexible} onChange={(e) => setRet(e.target.value)} />
                </div>
              </div>
              <label className="mt-2 flex items-center gap-2 text-sm">
                <input type="checkbox" className="h-4 w-4 accent-rose-600" checked={flexible} onChange={(e) => { setFlexible(e.target.checked); setError(""); }} />
                Not sure yet, show me ideas
              </label>
            </fieldset>
          )}

          <button className="btn-sun w-full py-3"><Search className="h-4 w-4" aria-hidden /> Search</button>
        </form>
      ) : (
        <form onSubmit={searchFlights} role="tabpanel" className="space-y-3">
          <fieldset className="flex gap-4 text-sm">
            <legend className="sr-only">Trip type</legend>
            {(["return", "oneway"] as const).map((t) => (
              <label key={t} className="inline-flex items-center gap-1.5 font-medium">
                <input type="radio" name="trip" className="h-4 w-4 accent-rose-600" checked={trip === t} onChange={() => setTrip(t)} />
                {t === "return" ? "Return" : "One way"}
              </label>
            ))}
          </fieldset>

          <div className="grid items-end gap-2 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
            <div>
              <label htmlFor="from" className="label">From</label>
              <PlaceSearchBox id="from" mode="flight" scope={scope} icon={Plane} iconClass="text-sky-600" placeholder="City or airport" value={from}
                onChange={(v) => { setFrom(v); setFromPlace(undefined); }} onPick={(p) => { setFrom(placeLabel(p)); setFromPlace(p); setError(""); }} />
            </div>
            <button type="button" className="btn-secondary mx-auto h-11 w-11 rounded-full p-0" aria-label="Swap from and to" onClick={() => { setFrom(to); setTo(from); setFromPlace(toPlace); setToPlace(fromPlace); }}>
              <ArrowLeftRight className="h-4 w-4" aria-hidden />
            </button>
            <div>
              <label htmlFor="to" className="label">To</label>
              <PlaceSearchBox id="to" mode="flight" scope={scope} icon={MapPin} placeholder={copy.to} value={to}
                onChange={(v) => { setTo(v); setToPlace(undefined); }} onPick={(p) => { setTo(placeLabel(p)); setToPlace(p); setError(""); }} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 xl:grid-cols-4">
            <div>
              <label htmlFor="depart" className="label">Depart</label>
              <input id="depart" type="date" min={today} className="input" value={depart} onChange={(e) => setDepart(e.target.value)} />
            </div>
            <div>
              <label htmlFor="ret" className="label">Return</label>
              <input id="ret" type="date" min={depart || today} className="input" value={ret} disabled={trip === "oneway"} onChange={(e) => setRet(e.target.value)} />
            </div>
            <div>
              <label htmlFor="adults" className="label">Adults</label>
              <select id="adults" className="input" value={adults} onChange={(e) => setAdults(+e.target.value)}>
                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => <option key={n}>{n}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="children" className="label">Children</label>
              <select id="children" className="input" value={children} onChange={(e) => setChildren(+e.target.value)}>
                {[0, 1, 2, 3, 4, 5, 6].map((n) => <option key={n}>{n}</option>)}
              </select>
            </div>
          </div>
          <button className="btn-sun w-full py-3"><Search className="h-4 w-4" aria-hidden /> Search flights</button>
        </form>
      )}

      {error && <p role="alert" className="mt-3 text-sm font-medium text-coral-600">{error}</p>}
    </div>
  );
}
