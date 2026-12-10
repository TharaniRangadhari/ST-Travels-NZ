// Builds a "Get a quote" link that carries what the visitor has already told us,
// so they don't have to type it again on the enquiry form.
export interface QuotePrefill {
  to?: string;
  depart?: string;
  ret?: string;
  adults?: number;
  children?: number;
  notes?: string;
}

export function quoteHref(p: QuotePrefill = {}) {
  const q = new URLSearchParams();
  if (p.to) q.set("to", p.to);
  if (p.depart) q.set("depart", p.depart);
  if (p.ret) q.set("return", p.ret);
  if (p.adults) q.set("adults", String(p.adults));
  if (p.children) q.set("children", String(p.children));
  if (p.notes) q.set("notes", p.notes.slice(0, 300));
  const s = q.toString();
  return s ? `/enquiry?${s}` : "/enquiry";
}

const ISO = /^\d{4}-\d{2}-\d{2}$/;

/** Reads a prefill back from the enquiry page's query string, ignoring anything malformed. */
export function readQuotePrefill(search: string): QuotePrefill {
  const q = new URLSearchParams(search);
  const date = (k: string) => {
    const v = q.get(k) ?? "";
    return ISO.test(v) ? v : undefined;
  };
  const count = (k: string, max: number) => {
    const n = Number(q.get(k));
    return Number.isInteger(n) && n > 0 ? Math.min(n, max) : undefined;
  };
  return {
    to: q.get("to")?.slice(0, 100) || undefined,
    depart: date("depart"),
    ret: date("return"),
    adults: count("adults", 9),
    children: count("children", 9),
    notes: q.get("notes")?.slice(0, 300) || undefined,
  };
}

/** Today's date in New Zealand as yyyy-mm-dd, for the earliest date a form accepts. */
export function todayNZ() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Pacific/Auckland" }).format(new Date());
}
