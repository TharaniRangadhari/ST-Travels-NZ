# TS Trip Hub — UI prototype

Clickable UI for ST Travels NZ's AI-assisted trip planner and advisor workbench (Design step of the SDLC plan).
Next.js 16 · TypeScript · Tailwind CSS 4. All data is mock and fake (`lib/data.ts`); no backend, AI or payments are connected yet.

```
npm install
npm run dev   # http://localhost:3000
```

## Screens
| Route | Who | What |
|---|---|---|
| `/` | Client | Home: New Zealand places, domestic flight search and popular domestic routes |
| `/overseas` | Client | Overseas destinations, world-wide place and flight search, official-source checklist |
| `/search` | Client | Results for any place (photo, description, nearby sights) or sample flights for any route; `scope=nz` keeps it to New Zealand |
| `/plan` | Client | AI trip planner chat (mock replies), AI-draft labels, official-source links, hand-off to advisor |
| `/enquiry` | Client | Quote request; names as on passport, passport-validity warning |
| `/trips`, `/trips/[id]` | Client | Trips, quote options in NZD, terms acknowledgement, test-mode deposit, local-time flights, masked passports, reminders |
| `/advisor` | Advisor | Dashboard: alerts, approvals, enquiries, audit trail |
| `/advisor/approvals` | Advisor | Review, edit, approve or reject AI drafts |
| `/advisor/alerts` | Advisor | Disruption watch (mock flight-status feed) |
| `/advisor/quotes/new` | Advisor | Quote builder with live totals and AI-drafted intro |
| `/legal` | All | Placeholder policy pages (lawyer review needed) |

Brand colours in `app/globals.css` are placeholders until ST Travels NZ confirms its palette.

## Place search

The place and flight boxes search any country, town, sight or airport as you type (at least 2 letters), and show matches in a list below the box.

- `GET /api/places?q=…&mode=place|flight&scope=world|nz` is answered by `lib/geo.ts`, which asks [Photon](https://photon.komoot.io) (OpenStreetMap search) and falls back to Open-Meteo geocoding. Results are cached in memory for 6 hours, and the browser never calls these services directly.
- The results page gets a short description, a photo and nearby sights from Wikipedia.
- Flying times for places that aren't in `lib/places.ts` are estimated from distance. All fares are samples.
- Credits required on the page: © OpenStreetMap contributors (ODbL); Wikipedia and Wikimedia Commons (CC BY-SA). Both public services are free for light use. Before launch, check their usage policies or host our own Photon.

## Backend: trip assistant

The chatbot (bottom right on client pages) is answered by Next.js route handlers in this app.

| Endpoint | What it does |
|---|---|
| `POST /api/chat` `{ "message": "..." }` | Returns `{ answer, related, ms }`. Answers from the FAQ store, or builds a flight / place answer from site data. Messages up to 500 characters; nothing is logged. |
| `GET /api/faqs` | All questions grouped and sorted by topic |
| `GET /api/faqs?id=booking-01` | One question with its answer |
| `GET /api/faqs?q=refund` | Best-matching questions |

- **Storage:** `data/faqs.json`: 50 questions in 9 topics, each with an answer, keywords and links. Edit it to change answers. Advisors can review them at `/advisor/faqs`.
- **Speed:** `lib/kb.ts` builds an in-memory search index once when the server starts (word → questions, with synonyms like luggage → baggage), so a lookup takes under 2 ms.
- **Test:** with the dev server running, `npm run test:chat` checks 31 everyday phrasings and input validation.
- **Rules:** answers never state prices, visa or health rules as facts; they link to official sources. Every answer is a draft until an advisor has checked it.
