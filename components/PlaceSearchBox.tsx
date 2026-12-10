"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Building2, Globe2, Landmark, Loader2, MapPin, Mountain, Plane, TreePalm, type LucideIcon } from "lucide-react";
import type { GeoKind, GeoPlace } from "@/lib/geo";

const ICONS: Partial<Record<GeoKind, LucideIcon>> = {
  Country: Globe2, Region: Globe2, City: Building2, Town: Building2, Suburb: Building2,
  Village: MapPin, Island: TreePalm, Airport: Plane, Attraction: Landmark, Nature: Mountain,
};

const TINT: Partial<Record<GeoKind, string>> = {
  Country: "from-violet-500 to-fuchsia-600", Region: "from-violet-500 to-fuchsia-600",
  City: "from-sky-500 to-teal-600", Town: "from-sky-500 to-teal-600", Airport: "from-orange-500 to-rose-600",
  Island: "from-teal-500 to-emerald-600", Attraction: "from-amber-500 to-orange-600", Nature: "from-emerald-500 to-teal-700",
};

/** Bold the part of the name that matches what was typed. */
function Highlight({ text, query }: { text: string; query: string }) {
  const i = text.toLowerCase().indexOf(query.trim().toLowerCase());
  if (!query.trim() || i < 0) return <>{text}</>;
  const end = i + query.trim().length;
  return <>{text.slice(0, i)}<mark className="bg-transparent font-extrabold text-ink">{text.slice(i, end)}</mark>{text.slice(end)}</>;
}

interface Props {
  id: string;
  value: string;
  onChange: (text: string) => void; // typing clears the picked place
  onPick: (place: GeoPlace) => void;
  mode?: "place" | "flight";
  scope?: "world" | "nz";
  placeholder?: string;
  icon?: LucideIcon;
  iconClass?: string;
  inputClass?: string;
  ariaLabel?: string;
}

/**
 * A search box that looks up any country, town, place or airport online as you type and lists the
 * matches below it. No list is shown until you type at least two letters.
 */
export function PlaceSearchBox({ id, value, onChange, onPick, mode = "place", scope = "world", placeholder, icon: Icon, iconClass = "text-rose-500", inputClass = "", ariaLabel }: Props) {
  const listId = useId();
  const [results, setResults] = useState<GeoPlace[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [active, setActive] = useState(-1);
  const [typed, setTyped] = useState(false); // only search after the user types, not for prefilled values
  const boxRef = useRef<HTMLDivElement>(null);

  // Debounced lookup: waits for a pause in typing, cancels requests that are no longer needed.
  useEffect(() => {
    const q = value.trim();
    if (!typed || q.length < 2) {
      setResults([]);
      setLoading(false);
      return;
    }
    const ctrl = new AbortController();
    setLoading(true);
    setFailed(false);
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/places?mode=${mode}&scope=${scope}&q=${encodeURIComponent(q)}`, { signal: ctrl.signal });
        const data = (await res.json()) as { results?: GeoPlace[]; error?: string };
        setResults(data.results ?? []);
        setFailed(!res.ok);
        setActive(-1);
      } catch (e) {
        if ((e as Error).name !== "AbortError") setFailed(true);
      } finally {
        if (!ctrl.signal.aborted) setLoading(false);
      }
    }, 250);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [value, mode, scope, typed]);

  // Close when clicking elsewhere.
  useEffect(() => {
    const close = (e: MouseEvent) => { if (!boxRef.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  function pick(p: GeoPlace) {
    onPick(p);
    setTyped(false);
    setOpen(false);
    setResults([]);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!open || results.length === 0) return;
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => (a + 1) % results.length); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => (a <= 0 ? results.length - 1 : a - 1)); }
    else if (e.key === "Enter" && active >= 0) { e.preventDefault(); pick(results[active]); }
    else if (e.key === "Escape") { setOpen(false); }
  }

  const showList = open && typed && value.trim().length >= 2;

  return (
    <div ref={boxRef} className="relative">
      {Icon && <Icon className={`pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 ${iconClass}`} aria-hidden />}
      <input
        id={id}
        role="combobox"
        aria-label={ariaLabel}
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
        autoComplete="off"
        spellCheck={false}
        maxLength={100}
        className={`input ${Icon ? "pl-10" : ""} ${inputClass}`}
        placeholder={placeholder}
        value={value}
        onChange={(e) => { onChange(e.target.value); setTyped(true); setOpen(true); }}
        onFocus={() => typed && setOpen(true)}
        onKeyDown={onKeyDown}
      />
      {loading && showList && <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted" aria-hidden />}

      {showList && (
        <div className="absolute left-0 right-0 top-full z-40 mt-1.5 overflow-hidden rounded-2xl bg-white text-left shadow-2xl shadow-sky-950/25 ring-1 ring-line">
          <ul id={listId} role="listbox" aria-label="Matching places" className="max-h-80 overflow-y-auto py-1">
            {results.map((p, i) => {
              const KindIcon = ICONS[p.kind] ?? MapPin;
              return (
                <li
                  key={p.id}
                  id={`${listId}-${i}`}
                  role="option"
                  aria-selected={i === active}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => pick(p)}
                  onMouseEnter={() => setActive(i)}
                  className={`flex cursor-pointer items-center gap-3 px-3 py-2 ${i === active ? "bg-sky-50" : ""}`}
                >
                  <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br text-white ${TINT[p.kind] ?? "from-slate-400 to-slate-600"}`}>
                    <KindIcon className="h-4 w-4" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm text-ink-soft">
                      <Highlight text={p.name} query={value} />
                      {p.code && <span className="ml-1.5 rounded bg-orange-100 px-1.5 py-0.5 font-mono text-[11px] font-bold text-orange-800">{p.code}</span>}
                    </span>
                    <span className="block truncate text-xs text-muted">
                      {p.detail ?? p.kind}{p.kind !== "Country" && <> · {p.area}</>}
                    </span>
                  </span>
                </li>
              );
            })}
            {!loading && results.length === 0 && (
              <li className="px-4 py-3 text-sm text-muted" role="presentation">
                {failed ? "Search is unavailable right now. Press Search to try anyway, or ask an advisor." : `No ${scope === "nz" ? "New Zealand " : ""}places found for “${value.trim()}”. Check the spelling or try a nearby town.`}
              </li>
            )}
            {loading && results.length === 0 && <li className="px-4 py-3 text-sm text-muted" role="presentation">Searching places…</li>}
          </ul>
          <p className="border-t border-line bg-canvas/60 px-3 py-1.5 text-[10px] text-muted">
            Place data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" className="underline">OpenStreetMap</a> contributors
          </p>
        </div>
      )}
    </div>
  );
}
