import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BookUser, ExternalLink, Globe2, HeartPulse, ShieldCheck, Wallet } from "lucide-react";
import { connection } from "next/server";
import { listFeaturedDestinations } from "@/lib/server/repo/catalog";
import { themedDestination } from "@/lib/theme";
import { TravelSearch } from "@/components/TravelSearch";

export const metadata: Metadata = {
  title: "Overseas trips",
  description: "Ideas for trips from New Zealand to Australia, the Pacific, Asia and beyond, with flights from Auckland and the official sources to check before you go.",
  alternates: { canonical: "/overseas" },
};

// Official sources only: we link to them rather than stating rules ourselves.
const beforeYouGo = [
  { icon: BookUser, title: "Passport", body: "Many countries need your passport valid for months beyond your return date. Check yours early.", href: "https://www.passports.govt.nz", label: "passports.govt.nz", color: "from-sky-500 to-indigo-500" },
  { icon: Globe2, title: "Visas and entry", body: "Rules depend on your passport and destination. Your advisor will point you to the official requirements.", href: "https://www.safetravel.govt.nz", label: "SafeTravel", color: "from-teal-500 to-emerald-500" },
  { icon: HeartPulse, title: "Health", body: "Some destinations recommend vaccinations. Talk to your doctor or a travel clinic well before you fly.", href: "https://www.safetravel.govt.nz", label: "SafeTravel", color: "from-rose-500 to-pink-600" },
  { icon: Wallet, title: "Insurance", body: "Get travel insurance as soon as you book, so you're covered if plans change.", href: "https://www.safetravel.govt.nz", label: "SafeTravel", color: "from-amber-400 to-orange-500" },
];

export default async function OverseasPage() {
  await connection();
  const featuredDestinations = listFeaturedDestinations().map(themedDestination);
  return (
    <>
      <section className="relative overflow-clip bg-gradient-to-br from-orange-600 via-rose-600 to-violet-700 text-white">
        <div className="pointer-events-none absolute -right-16 top-8 h-64 w-64 rounded-full bg-amber-300/50 blur-[2px]" aria-hidden />
        <div className="pointer-events-none absolute -left-24 bottom-0 h-64 w-64 rounded-full bg-sky-400/25 blur-3xl" aria-hidden />
        <div className="relative mx-auto grid max-w-7xl gap-8 px-4 pb-24 pt-8 sm:px-6 lg:grid-cols-2 lg:items-center">
          <div className="min-w-0">
            <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-sm font-medium ring-1 ring-white/25">
              <Globe2 className="h-4 w-4 text-amber-200" aria-hidden /> Overseas trips
            </p>
            <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">
              The world, <span className="bg-gradient-to-r from-amber-200 to-yellow-100 bg-clip-text text-transparent">from Aotearoa.</span>
            </h1>
            <p className="mt-4 max-w-xl text-lg text-white/90">
              Search any country, city or sight, compare sample flights from New Zealand, and let an ST advisor handle fares, connections and the fine print.
            </p>
          </div>
          <div className="mx-auto w-full min-w-0 max-w-xl">
            <TravelSearch initial={{ scope: "world" }} />
          </div>
        </div>
        <svg className="absolute bottom-0 left-0 w-full text-canvas" viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden>
          <path fill="currentColor" fillOpacity="0.35" d="M0 60c180 40 360 40 540 10s360-50 540-10 270 40 360 30v30H0z" />
          <path fill="currentColor" d="M0 90c240 30 480 20 720-5s480-30 720 5v30H0z" />
        </svg>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-6 pt-8 sm:px-6">
        <p className="text-sm font-bold uppercase tracking-wide text-orange-700">Where Kiwis are heading</p>
        <h2 className="mt-1 text-3xl font-extrabold tracking-tight">Popular overseas destinations</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {featuredDestinations.map((d) => (
            <Link key={d.name} href={`/search?type=places&q=${encodeURIComponent(d.search)}`} className="card group overflow-hidden transition hover:-translate-y-1 hover:shadow-xl">
              <div className={`relative h-48 overflow-hidden bg-gradient-to-br ${d.gradient}`}>
                <Image src={d.image} alt={d.place} fill sizes="(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw" className="object-cover transition duration-500 group-hover:scale-105" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/0 to-black/0" aria-hidden />
                <span className={`absolute left-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br ${d.gradient} text-white shadow-lg ring-2 ring-white/70`}>
                  <d.icon className="h-4 w-4" aria-hidden />
                </span>
                <span className="absolute bottom-3 left-4 text-sm font-semibold text-white drop-shadow">{d.place}</span>
              </div>
              <div className="p-5">
                <h3 className="text-lg font-bold">{d.name}</h3>
                <p className="mt-1 text-sm text-ink-soft">{d.blurb}</p>
                <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-sky-700">
                  Explore <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" aria-hidden />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="bg-gradient-to-b from-amber-50 via-rose-50 to-canvas pb-4 pt-6">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <p className="text-sm font-bold uppercase tracking-wide text-rose-700">Before you go overseas</p>
          <h2 className="mt-1 text-3xl font-extrabold tracking-tight">Check the official sources</h2>
          <p className="mt-2 text-ink-soft">We never guess at entry, visa or health rules. These are the New Zealand Government pages your advisor will use too.</p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {beforeYouGo.map((b) => (
              <div key={b.title} className="card p-5">
                <span className={`grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br ${b.color} text-white shadow-md`}>
                  <b.icon className="h-5 w-5" aria-hidden />
                </span>
                <h3 className="mt-3 font-bold">{b.title}</h3>
                <p className="mt-1.5 text-sm text-ink-soft">{b.body}</p>
                <a href={b.href} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-sky-700 underline-offset-2 hover:underline">
                  {b.label} <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                </a>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-0 pt-4 sm:px-6">
        <div className="relative overflow-clip rounded-3xl bg-gradient-to-r from-crimson-700 via-crimson-600 to-rosegold-600 px-8 py-7 text-white sm:px-12">
          <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight"><ShieldCheck className="h-6 w-6 text-amber-300" aria-hidden /> Planning a big trip?</h2>
              <p className="mt-1.5 text-white/90">Multi-stop, family reunions or a long OE: tell us the plan and an ST advisor will send a quote within one working day.</p>
            </div>
            <Link href="/enquiry" className="btn shrink-0 bg-white px-6 py-3 text-base text-teal-800 hover:bg-teal-50">
              Ask for a quote <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
