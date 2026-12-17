"use client";

import { useEffect } from "react";
import { RotateCcw, TriangleAlert } from "lucide-react";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center">
      <TriangleAlert className="mx-auto h-12 w-12 text-sun-500" aria-hidden />
      <h1 className="mt-4 text-2xl font-bold">Something went wrong</h1>
      <p className="mt-2 text-ink-soft">Sorry, this page didn&apos;t load. Please try again. If it keeps happening, contact us and quote reference {error.digest ?? "n/a"}.</p>
      <button className="btn-primary mt-6" onClick={reset}><RotateCcw className="h-4 w-4" aria-hidden /> Try again</button>
    </div>
  );
}
