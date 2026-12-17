import Link from "next/link";
import { Compass } from "lucide-react";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center">
      <Compass className="mx-auto h-12 w-12 text-crimson-600" aria-hidden />
      <h1 className="mt-4 text-2xl font-bold">We couldn&apos;t find that page</h1>
      <p className="mt-2 text-ink-soft">The link may be old, or the page may have moved. If you were looking for a trip, check you&apos;re signed in with the right account.</p>
      <div className="mt-6 flex justify-center gap-3">
        <Link href="/" className="btn-primary">Go to the home page</Link>
        <Link href="/trips" className="btn-secondary">My trips</Link>
      </div>
    </div>
  );
}
