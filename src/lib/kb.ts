// Trip assistant knowledge base: the FAQ store plus an in-memory search index.
// The index is built from the database once, then rebuilt only when an advisor edits an
// answer, so each question is answered with a few map lookups instead of a scan.
// Server-side only: imported by the API routes and advisor pages.
import "server-only";
import { airportLabel, formatDuration } from "@/lib/places";
import { listAirports, listDestinations } from "@/lib/server/repo/catalog";
import { AUCKLAND, estimateHours, geocodeFirst, knownAirportFor, type GeoPlace } from "@/lib/geo";
import { encodePlace, placeLabel } from "@/lib/geo-param";
import type { Category, ChatAnswer, ChatResult, Faq } from "@/lib/kb-types";
import { faqVersion, listCategories, listFaqs } from "@/lib/server/repo/faqs";

export type { Category, ChatAnswer, ChatResult, Faq, FaqLink } from "@/lib/kb-types";

// ---------- Text normalisation ----------

const STOPWORDS = new Set(
  "a an the i im i'm me my we our you your is are am be do does did can could should would will to of in on at for from with and or if it its this that what whats how when where who which there their them they have has had get got any some about please just".split(" "),
);

// Map everyday words onto the words the FAQs use.
const SYNONYMS: Record<string, string> = {
  luggage: "baggage", bag: "baggage", bags: "baggage", suitcase: "baggage", suitcases: "baggage",
  canceled: "cancel", cancelled: "cancel", cancelling: "cancel", cancellation: "cancel",
  refunds: "refund", refundable: "refund",
  kids: "child", kid: "child", children: "child", toddler: "child", toddlers: "child",
  plane: "flight", planes: "flight", airfare: "fare", airfares: "fare", tickets: "ticket",
  cost: "price", costs: "price", prices: "price", expensive: "price", cheap: "price", cheapest: "price",
  holidays: "holiday", vacation: "holiday", trips: "trip",
  agent: "advisor", adviser: "advisor", consultant: "advisor", human: "advisor", someone: "advisor",
  jabs: "vaccine", shots: "vaccine", immunisation: "vaccine", vaccinations: "vaccine", vaccination: "vaccine",
  checkin: "check", "check-in": "check",
  eticket: "ticket", "e-ticket": "ticket",
  whanau: "family", relatives: "family", parents: "family",
  amend: "change", reschedule: "change", modify: "change",
};

function stem(w: string) {
  if (w.length > 5 && w.endsWith("ing")) return w.slice(0, -3);
  if (w.length > 4 && w.endsWith("ed")) return w.slice(0, -2);
  if (w.length > 4 && w.endsWith("es") && !w.endsWith("ses")) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith("s") && !w.endsWith("ss")) return w.slice(0, -1);
  return w;
}

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "") // whānau → whanau
    .replace(/-/g, "") // e-tickets → etickets, check-in → checkin
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/[\s]+/)
    .filter(Boolean)
    .map((w) => SYNONYMS[w] ?? w)
    .filter((w) => !STOPWORDS.has(w))
    .map(stem)
    .map((w) => SYNONYMS[w] ?? w); // catch plurals of synonyms, e.g. etickets → eticket → ticket
}

// ---------- Index (rebuilt when the FAQ store changes) ----------

interface Posting { faq: Faq; weight: number }
interface KbState {
  version: number;
  categories: Category[];
  faqs: Faq[];
  byId: Map<string, Faq>;
  index: Map<string, Posting[]>;
  exact: Map<string, Faq>;
  idf: Map<string, number>;
}

let state: KbState | undefined;

function kb(): KbState {
  const v = faqVersion();
  if (!state || state.version !== v) state = build(v);
  return state;
}

function build(version: number): KbState {
  const categories = listCategories();
  const faqs: Faq[] = listFaqs().map(({ id, category, question, answer, keywords, links }) => ({ id, category, question, answer, keywords, links }));
  const index = new Map<string, Posting[]>();
  const exact = new Map<string, Faq>();
  for (const faq of faqs) {
  exact.set(tokenize(faq.question).join(" "), faq);
  const weights = new Map<string, number>();
  for (const t of tokenize(faq.question)) weights.set(t, Math.max(weights.get(t) ?? 0, 1.5));
  for (const t of faq.keywords.flatMap(tokenize)) weights.set(t, Math.max(weights.get(t) ?? 0, 2));
  for (const [t, weight] of weights) {
    if (!index.has(t)) index.set(t, []);
    index.get(t)!.push({ faq, weight });
    }
  }
  const idf = new Map<string, number>();
  for (const [t, postings] of index) idf.set(t, Math.log(faqs.length / postings.length) + 1);
  return { version, categories, faqs, byId: new Map(faqs.map((f) => [f.id, f])), index, exact, idf };
}

export const getCategories = () => kb().categories;
export const getFaqs = () => kb().faqs;
export const getFaq = (id: string) => kb().byId.get(id);
export function getIndexStats() {
  const k = kb();
  return { faqs: k.faqs.length, categories: k.categories.length, terms: k.index.size };
}

// ---------- Search ----------

export function searchFaqs(query: string, limit = 4) {
  const tokens = [...new Set(tokenize(query))];
  if (tokens.length === 0) return [];
  const { exact, idf, index } = kb();

  const hit = exact.get(tokens.join(" ")) ?? exact.get(tokenize(query).join(" "));
  if (hit) return [{ faq: hit, score: 99, coverage: 1 }];

  const scores = new Map<string, { faq: Faq; score: number; matched: number }>();
  let possible = 0;
  for (const t of tokens) {
    const w = idf.get(t) ?? 0;
    possible += w || 1;
    for (const p of index.get(t) ?? []) {
      const s = scores.get(p.faq.id) ?? { faq: p.faq, score: 0, matched: 0 };
      s.score += w * p.weight;
      s.matched += w;
      scores.set(p.faq.id, s);
    }
  }
  return [...scores.values()]
    .map((s) => ({ faq: s.faq, score: s.score, coverage: s.matched / possible }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

// ---------- Live answers built from site data (flights and places) ----------

const FLIGHT_WORDS = /\b(flight|flights|fly|flying|fare|fares|airfare|ticket|tickets)\b/;
const PLACE_WORDS = /\b(idea|ideas|visit|visiting|trip|holiday|go|going|travel|about|recommend|things|see|do)\b/;
// Questions about these topics are better answered by the reviewed FAQ than by a flight or place card.
const FAQ_FIRST = new Set(["documents", "insurance", "baggage", "payments", "changes"]);

function flightAnswer(q: string): ChatAnswer | undefined {
  if (!FLIGHT_WORDS.test(q)) return;
  const a = listAirports().find((x) => x.region !== "nz" && (q.includes(x.city.toLowerCase()) || new RegExp(`\\b${x.code.toLowerCase()}\\b`).test(q)));
  if (!a) return;
  return {
    source: "flight",
    draft: true,
    text: `Flights from Auckland to ${a.city} take about ${formatDuration(Math.round(a.hoursFromAKL * 60))}. I can show you sample options; an advisor then checks live prices and availability.`,
    links: [{ label: `See flights to ${a.city}`, href: `/search?type=flights&from=${encodeURIComponent("Auckland (AKL)")}&to=${encodeURIComponent(airportLabel(a))}` }],
  };
}

function placeAnswer(q: string, bare: boolean): ChatAnswer | undefined {
  if (!bare && !PLACE_WORDS.test(q)) return;
  const places = listDestinations();
  const p = places.find((x) => q.includes(x.name.toLowerCase())) ?? places.find((x) => q.includes(x.country.toLowerCase()));
  if (!p) return;
  return {
    source: "place",
    draft: true,
    text: `${p.name}: ${p.blurb} The best time to go is ${p.bestTime}.`,
    links: [
      { label: `Explore ${p.name}`, href: `/search?type=places&q=${encodeURIComponent(p.name)}` },
      { label: "Plan with AI", href: "/plan" },
    ],
  };
}

const FALLBACK: ChatAnswer = {
  source: "fallback",
  text: "I'm not sure about that one. I can help with places to visit, flights, quotes, payments, changes and travel documents, or an ST advisor can answer it for you.",
  links: [{ label: "Ask an advisor", href: "/enquiry" }, { label: "Search places", href: "/search?type=places" }],
};

// ---------- Any other place in the world (online search) ----------

const LEADS = "to|in|for|visit|visiting|about|at|near|around|from";
// Greedy prefix so the LAST lead word wins: "things to do in Banff" → "Banff".
const PLACE_LEAD = new RegExp(`^.*\\b(?:${LEADS})\\s+(.+)$`);
const FILLER = /\b(please|now|soon|next (?:week|month|year)|this (?:week|month|year)|(?:in|on|for) (?:january|february|march|april|may|june|july|august|september|october|november|december|summer|winter|spring|autumn)|with (?:(?:my|our|the) )?(?:kids|children|family|friends|toddlers?|babies|a baby|infants?|teens|teenagers|grandparents|parents|partner|wife|husband)|for \d+ (?:days|nights|weeks))\b.*$/;
const NOT_PLACES = new Set(["me", "you", "it", "there", "here", "a holiday", "holiday", "trip", "a trip", "do", "see", "go", "visit"]);

/** Pull the likely place name out of a message such as "flights to Queenstown please". */
function placeCandidate(q: string, bare: boolean): string | undefined {
  const text = q.replace(/[?!.,]+/g, " ").replace(/\s+/g, " ").trim().replace(FILLER, "").trim()
    .replace(/(\bto\s+.+?)\s+from\s+.+$/, "$1"); // "to Sydney from Auckland" → keep the destination
  const lead = PLACE_LEAD.exec(text)?.[1];
  const c = (lead ?? (bare ? text : "")).replace(/^(the|a|an)\s+/, "").trim();
  return c.length >= 2 && c.length <= 60 && !NOT_PLACES.has(c) ? c : undefined;
}

/** Accept a search result only if its name really matches what was asked, to avoid odd guesses. */
function matches(p: GeoPlace, candidate: string) {
  const name = p.name.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  const c = candidate.toLowerCase();
  const first = c.split(" ")[0];
  return name === c || name.startsWith(`${c} `) || name.startsWith(`${c},`) || c.endsWith(name) || (first.length >= 5 && name.startsWith(first));
}

const article = (w: string) => (/^[aeiou]/.test(w) ? "an " : "a ") + w;

async function onlineAnswer(q: string, bare: boolean): Promise<ChatAnswer | undefined> {
  const wantsFlight = FLIGHT_WORDS.test(q);
  if (!bare && !wantsFlight && !PLACE_WORDS.test(q)) return;
  const candidate = placeCandidate(q, bare);
  if (!candidate) return;
  const p = await geocodeFirst(candidate, wantsFlight ? "flight" : "place").catch(() => undefined);
  if (!p || !matches(p, candidate)) return;

  const known = knownAirportFor(p);
  const hours = known && known.code !== "AKL" ? known.hoursFromAKL : estimateHours(AUCKLAND, p);
  const where = p.kind === "Country" ? "" : ` in ${p.area}`;
  const flying = p.countryCode === "NZ" && hours < 1.2 ? "" : ` It is about ${formatDuration(Math.round(hours * 60))} flying from Auckland${known ? "" : " (an estimate)"}.`;
  const geo = encodePlace(p);
  const flightsHref = `/search?type=flights&from=${encodeURIComponent("Auckland (AKL)")}&to=${encodeURIComponent(placeLabel(p))}&toGeo=${encodeURIComponent(geo)}`;
  const placeHref = `/search?type=places&q=${encodeURIComponent(p.name)}&geo=${encodeURIComponent(geo)}`;
  return wantsFlight
    ? {
        source: "flight",
        draft: true,
        text: `I found ${placeLabel(p)}${["Attraction", "Nature", "Airport", "Region"].includes(p.kind) ? ` (${(p.detail ?? p.kind).toLowerCase()}${where})` : ""}.${flying} I can show sample flight options; an advisor then checks live prices, the best airport and availability.`,
        links: [{ label: `See flights to ${p.name}`, href: flightsHref }, { label: `About ${p.name}`, href: placeHref }],
      }
    : {
        source: "place",
        draft: true,
        text: `${p.name} is ${article((p.detail ?? p.kind).toLowerCase())}${where || ` in ${p.country}`}.${flying} See photos, things to do nearby and flight options, or ask an advisor to plan it.`,
        links: [{ label: `Explore ${p.name}`, href: placeHref }, { label: "Find flights", href: flightsHref }],
      };
}

export async function answer(message: string): Promise<ChatResult> {
  const q = message.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  const results = searchFaqs(message);
  const best = results[0];
  const confident = best && best.score >= 4 && best.coverage >= 0.4;

  const toRelated = (list: typeof results, skip?: string) =>
    list.filter((r) => r.faq.id !== skip).slice(0, 3).map((r) => ({ id: r.faq.id, question: r.faq.question }));

  if (confident && (FAQ_FIRST.has(best.faq.category) || best.score === 99)) {
    return withSiblings({ answer: fromFaq(best.faq), related: toRelated(results, best.faq.id) });
  }

  const live = flightAnswer(q) ?? placeAnswer(q, tokenize(message).length <= 2);
  if (live) return { answer: live, related: toRelated(results) };

  // A named place anywhere in the world ("flights to Queenstown", "things to do in Banff").
  // Short bare messages ("Zanzibar") are only looked up when no help answer fits.
  const online = await onlineAnswer(q, !confident && tokenize(message).length <= 3);
  if (online) return { answer: online, related: toRelated(results) };

  if (confident) return withSiblings({ answer: fromFaq(best.faq), related: toRelated(results, best.faq.id) });

  return { answer: FALLBACK, related: toRelated(results) };
}

/** Top up related questions with others from the same topic, so every FAQ answer suggests a next question. */
function withSiblings(result: ChatResult): ChatResult {
  const { faqId, category } = result.answer;
  if (!faqId || result.related.length >= 3) return result;
  const seen = new Set([faqId, ...result.related.map((r) => r.id)]);
  const extra = kb().faqs.filter((f) => f.category === category && !seen.has(f.id)).slice(0, 3 - result.related.length);
  return { ...result, related: [...result.related, ...extra.map((f) => ({ id: f.id, question: f.question }))] };
}

function fromFaq(f: Faq): ChatAnswer {
  return { source: "faq", faqId: f.id, category: f.category, text: f.answer, links: f.links };
}

export function groupedFaqs() {
  const { categories, faqs } = kb();
  return categories.map((c) => ({ ...c, faqs: faqs.filter((f) => f.category === c.id).map((f) => ({ id: f.id, question: f.question })) }));
}
