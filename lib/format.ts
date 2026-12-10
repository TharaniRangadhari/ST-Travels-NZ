// NZ localisation helpers: NZD, dd/mm/yyyy, local time per city.

const nzd = new Intl.NumberFormat("en-NZ", { style: "currency", currency: "NZD" });

export function formatNZD(amount: number) {
  return nzd.format(amount);
}

/** Round to cents to keep quote totals exact. */
export function cents(n: number) {
  return Math.round(n * 100) / 100;
}

export function formatDate(iso: string) {
  return new Intl.DateTimeFormat("en-NZ", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Pacific/Auckland" }).format(new Date(iso));
}

/** Show a UTC instant in a city's own time zone, e.g. "Sat 03/07/2027, 9:00 am". */
export function formatLocal(isoUtc: string, tz: string) {
  const d = new Date(isoUtc);
  const date = new Intl.DateTimeFormat("en-NZ", { weekday: "short", day: "2-digit", month: "2-digit", year: "numeric", timeZone: tz }).format(d);
  const time = new Intl.DateTimeFormat("en-NZ", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: tz }).format(d);
  return { date, time };
}

/** Mask a passport number for display: TEST00112 → •••••0112 */
export function maskPassport(n: string) {
  return "•".repeat(Math.max(0, n.length - 4)) + n.slice(-4);
}

export function monthsBetween(fromIso: string, toIso: string) {
  const a = new Date(fromIso);
  const b = new Date(toIso);
  return (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth()) - (b.getDate() < a.getDate() ? 1 : 0);
}
