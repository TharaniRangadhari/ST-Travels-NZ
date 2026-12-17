import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-8 bg-gradient-to-br from-crimson-900 via-crimson-800 to-rosegold-700 text-white">
      <div className="h-1.5 bg-gradient-to-r from-sky-500 via-teal-400 via-30% via-amber-400 via-60% to-rose-500" aria-hidden />
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 text-sm text-white/80 sm:px-6 md:grid-cols-4">
        <div className="md:col-span-2">
          <p className="font-semibold text-white">ST Travels NZ</p>
          <p className="mt-2 max-w-md">
            AI helps us draft ideas and messages faster. A real ST advisor checks every itinerary, price and message before it reaches you.
            Our planner is not a substitute for advice from your advisor.
          </p>
          <p className="mt-3 text-xs text-white/70">TAANZ membership details: to be confirmed.</p>
        </div>
        <div>
          <p className="font-semibold text-white">Policies</p>
          <ul className="mt-2 space-y-1.5">
            <li><Link href="/legal#terms" className="hover:text-amber-300">Booking terms</Link></li>
            <li><Link href="/legal#cancellation" className="hover:text-amber-300">Cancellation and changes</Link></li>
            <li><Link href="/legal#privacy" className="hover:text-amber-300">Privacy policy</Link></li>
            <li><Link href="/legal#complaints" className="hover:text-amber-300">Complaints</Link></li>
          </ul>
        </div>
        <div>
          <p className="font-semibold text-white">Contact</p>
          <ul className="mt-2 space-y-1.5">
            <li>Phone: to be confirmed</li>
            <li>Email: to be confirmed</li>
            <li>Mon–Fri 9 am – 5:30 pm NZT</li>
          </ul>
        </div>
      </div>
      <p className="border-t border-white/10 py-4 text-center text-xs text-white/70">Demo site: all names, bookings and passport numbers are fake · Place search © <a href="https://www.openstreetmap.org/copyright" className="underline">OpenStreetMap contributors</a> (ODbL) · Descriptions from <a href="https://www.wikipedia.org" className="underline">Wikipedia</a> (CC BY-SA) · Photos from <a href="https://commons.wikimedia.org" className="underline">Wikimedia Commons</a> and <a href="https://unsplash.com" className="underline">Unsplash</a></p>
    </footer>
  );
}
