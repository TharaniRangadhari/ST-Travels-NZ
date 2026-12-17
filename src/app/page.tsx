import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BellRing, CalendarCheck, Clock, Globe2, Lock, MapPin, Plane, ShieldCheck, Sparkles, UserRound, Link2 } from "lucide-react";
import { connection } from "next/server";
import { themedDestination } from "@/lib/theme";
import { TravelSearch } from "@/components/TravelSearch";
import { estimateHours } from "@/lib/geo";
import { airportLabel, formatDuration } from "@/lib/places";
import { listFeaturedDestinations, listFeaturedRoutes, listNzPlaces } from "@/lib/server/repo/catalog";
import { nzPlaceHref } from "@/lib/nz";

// "Russell Lupins. Lake Tekapo. NZ" by Bernard Spragg, CC0 (public domain), via Wikimedia Commons.
// Kept locally so the hero doesn't depend on Wikimedia; the static import lets Next.js size and convert it.
import heroPhoto from "@public/hero-lake-tekapo.jpg";

function popularRoutes() {
  return listFeaturedRoutes().map(({ from, to }) => {
    const hours = from.code === "AKL" ? to.hoursFromAKL : to.code === "AKL" ? from.hoursFromAKL : estimateHours(from, to);
    const href = `/search?${new URLSearchParams({ type: "flights", scope: "nz", from: airportLabel(from), to: airportLabel(to), trip: "return", adults: "2", children: "0" })}`;
    return { from, to, hours, href };
  });
}

const steps = [
  { icon: Sparkles, title: "Sketch it with AI", body: "Tell our planner who's going, when and your budget. It drafts a starting itinerary in seconds.", color: "bg-violet-100 text-violet-700", bar: "bg-violet-500" },
  { icon: UserRound, title: "An ST advisor takes over", body: "A real person checks fares, rules and timings, then sends you a quote in NZD with the supplier's terms.", color: "bg-sky-100 text-sky-700", bar: "bg-sky-500" },
  { icon: CalendarCheck, title: "Book and relax", body: "Pay your deposit securely. We remind you about passports, payments and check-in.", color: "bg-amber-100 text-amber-700", bar: "bg-amber-400" },
  { icon: BellRing, title: "We watch your flights", body: "If plans change, your advisor is alerted and already has rebooking options ready for you.", color: "bg-rose-100 text-rose-700", bar: "bg-rose-500" },
];

const promises = [
  { icon: ShieldCheck, title: "A person approves everything", body: "No itinerary, quote or message reaches you until an ST advisor has checked it.", color: "from-teal-500 to-emerald-500" },
  { icon: Link2, title: "Sources, not guesses", body: "Visa, entry and health rules link to the official government page. We never make them up.", color: "from-sky-500 to-indigo-500" },
  { icon: Lock, title: "Your passport stays private", body: "Passport numbers are encrypted, masked on screen and never sent to the AI.", color: "from-orange-400 to-rose-500" },
];

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default async function Home() {
  // Places, routes and destinations come from the database, so render per request.
  await connection();
  const nzPlaces = listNzPlaces();
  const routes = popularRoutes();
  const featuredDestinations = listFeaturedDestinations().map(themedDestination);
  return (
    <>
      {/* Hero: lupins at Lake Tekapo; the text sits on a frosted panel so the photo stays clear */}
      <section className="relative overflow-clip bg-orange-50 text-ink">
        <Image
          src={heroPhoto}
          alt=""
          fill
          loading="eager"
          fetchPriority="high"
          placeholder="blur"
          quality={60}
          sizes="100vw"
          className="object-cover object-[center_55%]"
        />
        <div className="relative mx-auto grid max-w-7xl gap-8 px-4 pb-24 pt-6 sm:px-6 md:pt-8 lg:grid-cols-2 lg:items-center">
          {/* Frosted panel keeps the text readable while the photo stays clear around it */}
          <div className="min-w-0 rounded-3xl bg-white/75 p-6 lg:max-w-[40rem] shadow-xl shadow-black/10 ring-1 ring-white/60 backdrop-blur-md sm:p-8">
            <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/70 px-3 py-1 text-sm font-semibold text-orange-800 ring-1 ring-orange-200 backdrop-blur">
              <MapPin className="h-4 w-4 text-rose-600" aria-hidden /> Explore Aotearoa
            </p>
            <h1 className="text-4xl font-extrabold leading-[1.08] tracking-tight text-slate-900 sm:text-5xl xl:text-[3.4rem]">
              Holidays at home and visiting whānau,{" "}
              <span className="bg-gradient-to-r from-orange-600 via-rose-600 to-pink-600 bg-clip-text text-transparent">planned properly.</span>
            </h1>
            <p className="mt-4 max-w-xl text-lg text-slate-700">
              Find places to go and domestic flights across Aotearoa. An ST Travels NZ advisor sorts the fares, the fine print and anything that goes wrong along the way.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/plan" className="btn-sun px-6 py-3 text-base">
                Start planning <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
              <Link href="/overseas" className="btn border border-orange-300 bg-white/70 px-6 py-3 text-base text-orange-900 backdrop-blur hover:bg-white">
                <Globe2 className="h-4 w-4" aria-hidden /> Going overseas?
              </Link>
            </div>
          </div>

          {/* Search: places in New Zealand and domestic flights */}
          <div className="mx-auto w-full min-w-0 max-w-xl lg:mr-0 lg:max-w-md">
            <TravelSearch initial={{ scope: "nz" }} />
          </div>
        </div>

        <svg className="absolute bottom-0 left-0 w-full text-canvas" viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden>
          <path fill="currentColor" fillOpacity="0.35" d="M0 60c180 40 360 40 540 10s360-50 540-10 270 40 360 30v30H0z" />
          <path fill="currentColor" d="M0 90c240 30 480 20 720-5s480-30 720 5v30H0z" />
        </svg>
      </section>

      {/* New Zealand places */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <p className="text-sm font-bold uppercase tracking-wide text-orange-700">Explore Aotearoa</p>
        <h2 className="mt-1 text-3xl font-extrabold tracking-tight">Places to go in New Zealand</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {nzPlaces.map((p) => (
            <Link key={p.name} href={nzPlaceHref(p)} className="card group overflow-hidden transition hover:-translate-y-1 hover:shadow-xl">
              <div className="relative h-44 overflow-hidden bg-gradient-to-br from-teal-600 to-sky-700">
                <Image src={p.image} alt={p.imageAlt ?? p.name} fill sizes="(min-width: 1024px) 300px, (min-width: 640px) 50vw, 100vw" className="object-cover transition duration-500 group-hover:scale-105" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/0 to-black/0" aria-hidden />
                <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-0.5 text-xs font-bold text-teal-800 shadow">{p.island}</span>
                <span className="absolute bottom-3 left-4 text-sm font-semibold text-white drop-shadow">{p.region}</span>
              </div>
              <div className="p-5">
                <h3 className="text-lg font-bold">{p.name}</h3>
                <p className="mt-1 text-sm text-ink-soft">{p.blurb}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {p.tags.map((t) => <span key={t} className="rounded-full bg-sky-50 px-2 py-0.5 text-xs font-semibold text-sky-800 ring-1 ring-sky-200">{t}</span>)}
                </div>
              </div>
            </Link>
          ))}
        </div>
        <p className="mt-3 text-xs leading-relaxed text-muted">
          Photos via Wikimedia Commons:{" "}
          {nzPlaces.map((p, i) => (
            <span key={p.name}>
              {p.name}{" "}
              <a href={`https://commons.wikimedia.org/wiki/File:${encodeURIComponent(p.credit.file.replace(/ /g, "_"))}`} className="underline" target="_blank" rel="noreferrer">
                {p.credit.author}
              </a>{" "}
              ({p.credit.license}){i < nzPlaces.length - 1 ? "; " : "."}
            </span>
          ))}{" "}
          Hero: Bernard Spragg (CC0).
        </p>
      </section>

      {/* Domestic flights */}
      <section className="bg-gradient-to-br from-crimson-800 via-crimson-700 to-rosegold-600 py-10 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <p className="text-sm font-bold uppercase tracking-wide text-amber-300">Domestic flights</p>
          <h2 className="mt-1 text-3xl font-extrabold tracking-tight">Popular routes around the motu</h2>
          <p className="mt-2 text-white/85">See sample times and fares, then an ST advisor checks live prices and books it for you.</p>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {routes.map((r) => (
              <li key={r.from.code + r.to.code}>
                <Link href={r.href} className="group flex h-full flex-col rounded-2xl bg-white/10 p-5 ring-1 ring-white/20 backdrop-blur transition hover:-translate-y-0.5 hover:bg-white/15">
                  <div className="flex items-center justify-between gap-2 text-2xl font-extrabold">
                    <span>{r.from.code}</span>
                    <Plane className="h-5 w-5 text-amber-300" aria-hidden />
                    <span>{r.to.code}</span>
                  </div>
                  <p className="mt-1 text-sm text-white/85">{r.from.city} to {r.to.city}</p>
                  <p className="mt-3 inline-flex items-center gap-1.5 text-sm text-white/80">
                    <Clock className="h-4 w-4" aria-hidden /> About {formatDuration(Math.round(r.hours * 60))}{r.from.code === "AKL" || r.to.code === "AKL" ? "" : " (estimate)"}
                  </p>
                  <span className="mt-auto pt-3 text-sm font-semibold text-amber-300">See sample flights <ArrowRight className="inline h-4 w-4 transition group-hover:translate-x-1" aria-hidden /></span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Overseas teaser: details live on the Overseas page */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="card grid overflow-hidden md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="p-8">
            <p className="text-sm font-bold uppercase tracking-wide text-rose-700">Heading further?</p>
            <h2 className="mt-1 text-3xl font-extrabold tracking-tight">Overseas trips</h2>
            <p className="mt-2 text-ink-soft">Australia, the Pacific Islands, India, Asia, the USA and Europe: search any destination in the world and compare sample flights from New Zealand.</p>
            <Link href="/overseas" className="btn-primary mt-5">
              <Globe2 className="h-4 w-4" aria-hidden /> Explore overseas
            </Link>
          </div>
          <div className="grid grid-cols-3 gap-1 p-1">
            {featuredDestinations.map((d) => (
              <div key={d.name} className={`relative h-28 overflow-hidden rounded-xl bg-gradient-to-br ${d.gradient} md:h-auto`}>
                <Image src={d.image} alt="" fill sizes="200px" className="object-cover" />
                <span className="absolute bottom-1.5 left-2 text-xs font-bold text-white drop-shadow">{d.name}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="bg-gradient-to-b from-sky-50 via-violet-50 to-canvas pb-4 pt-8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <p className="text-sm font-bold uppercase tracking-wide text-violet-700">Simple as</p>
          <h2 className="mt-1 text-3xl font-extrabold tracking-tight">How it works</h2>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((s, i) => (
              <div key={s.title} className="card relative overflow-clip p-5">
                <div className={`absolute inset-x-0 top-0 h-1.5 ${s.bar}`} aria-hidden />
                <div className="flex items-center gap-3">
                  <span className={`grid h-9 w-9 place-items-center rounded-lg ${s.color}`}>
                    <s.icon className="h-5 w-5" aria-hidden />
                  </span>
                  <span className="text-sm font-semibold text-muted">Step {i + 1}</span>
                </div>
                <h3 className="mt-3 font-bold">{s.title}</h3>
                <p className="mt-1.5 text-sm text-ink-soft">{s.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Promises */}
      <section className="mx-auto max-w-7xl px-4 pb-5 pt-4 sm:px-6">
        <div className="grid gap-4 md:grid-cols-3">
          {promises.map((p) => (
            <div key={p.title} className="card flex items-start gap-4 p-5">
              <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br ${p.color} text-white shadow-md`}>
                <p.icon className="h-5 w-5" aria-hidden />
              </span>
              <div className="min-w-0">
                <h3 className="font-bold">{p.title}</h3>
                <p className="mt-1 text-sm text-ink-soft">{p.body}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Sunset call to action */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="relative overflow-clip rounded-3xl bg-gradient-to-r from-orange-600 via-rose-600 to-violet-700 px-8 py-7 text-white sm:px-12">
          <div className="pointer-events-none absolute -right-10 -top-16 h-56 w-56 rounded-full bg-amber-300/40 blur-2xl" aria-hidden />
          <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-3xl font-extrabold tracking-tight">Ready for your next adventure?</h2>
              <p className="mt-1.5 text-white/90">Get ideas in seconds, and a real quote from an ST advisor within one working day.</p>
            </div>
            <Link href="/plan" className="btn shrink-0 bg-white px-6 py-3 text-base text-rose-700 hover:bg-rose-50">
              Start planning <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
