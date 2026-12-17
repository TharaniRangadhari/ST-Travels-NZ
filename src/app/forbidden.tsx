import Link from "next/link";
import { ShieldAlert } from "lucide-react";

export default function Forbidden() {
  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center">
      <ShieldAlert className="mx-auto h-12 w-12 text-crimson-600" aria-hidden />
      <h1 className="mt-4 text-2xl font-bold">This page is for ST Travels NZ staff</h1>
      <p className="mt-2 text-ink-soft">You&apos;re signed in with a client account. Your trips and quotes are under My trips.</p>
      <Link href="/trips" className="btn-primary mt-6">Go to My trips</Link>
    </div>
  );
}
