# TS Trip Hub

Trip planning site and advisor workbench for ST Travels NZ. Clients plan with AI ideas, ask for a quote, and pay a deposit; advisors check every AI draft, build quotes and watch for flight disruptions.

**Rules the code enforces:** AI drafts, a person approves. Prices, visa and health rules are never stated as fact; answers link to official sources. All data in this repository is fake; no real passport or card data.

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · SQLite (`node:sqlite`) · Claude API · Vitest · Playwright.

## Quick start

Needs Node 24 or later.

```
npm install
npm run dev        # http://localhost:3000
```

The first start creates `.data/trip-hub.db` with the site content (assistant answers, the trip planner's question bank, airports, destinations and places in Aotearoa, loaded from `data/*.json`) and demo data. Later migrations fill any new content table on the next start. Demo sign-ins (one client, one advisor) are listed at the top of `src/lib/server/db/seed.ts`. To start again from scratch: `npm run db:reset`.

No settings are needed locally. See `.env.example` for everything you can set, and [docs/SETUP.md](docs/SETUP.md) for production.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build and server |
| `npm run typecheck` | TypeScript check |
| `npm test` | Unit tests (Vitest, throwaway database) |
| `npm run test:e2e` | Browser, API, keyboard and accessibility tests (Playwright; own server on port 3100 with a fresh database; uses installed Edge locally) |
| `npm run test:automation` | UI automation with page objects ([tests/automation](tests/automation/README.md)); same isolated server |
| `npm run test:smoke` | Short, read-only release check ([tests/smoke](tests/smoke/smoke.spec.ts)); set `SMOKE_BASE_URL` to check a deployed site |
| `npm run test:all` | Type check, unit tests and all Playwright suites (e2e, automation, smoke) |
| `npm run test:chat` | Trip assistant phrasing check against a running server |
| `npm run test:coverage` | Rebuilds [docs/TEST-COVERAGE.md](docs/TEST-COVERAGE.md): the 352 cases in the test-case PDF against the tests that prove them |
| `npm run perf` | Throttled phone speed check against a running production build ([docs/PERFORMANCE.md](docs/PERFORMANCE.md)) |
| `npm run db:reset` | Delete the local database |
| `npm run db:backup` | Consistent backup of the database, safe while running |
| `npm run db:make-advisor -- <email>` | Give a signed-up account the advisor role |

## Folder structure

```
src/                    application code (Next.js src layout)
  app/                  pages, layouts, API routes (app/api/**/route.ts), error pages
  components/           shared UI
  lib/                  browser-safe helpers, types, validation
    server/             server-only code
      ai/               Claude client, planner, drafter
      auth/             passwords, sessions, guards
      db/               connection, migrations, seed
      integrations/     payment, email and flight-status adapters
      repo/             all SQL
  instrumentation.ts    start-up checks and render error logging
  proxy.ts              sign-in redirects
data/                   first-start content (help answers, catalog, planner questions)
public/                 static files
tests/                  unit/, e2e/, automation/, smoke/
scripts/dev/            test and measurement tools
scripts/ops/            server tasks (backup, make advisor)
deploy/                 compose file (app + hourly scheduler)
Dockerfile              production image (standalone build, non-root, health check)
Documents/              SDLC documents
docs/                   operational guides
```

## Production release

- Build the image: `docker build --build-arg APP_VERSION=<commit> -t trip-hub .` (or run `npm run build` and `npm start` on a Node 24 host).
- `GET /api/health` answers 200 when the server and database are ready (used by Docker's health check and uptime monitors).
- The server checks its settings and migrates the database at start-up, then logs a "Ready" line; in production logs are JSON lines.
- After each deployment run the smoke suite against the site. See [Documents/06-Deployment](Documents/06-Deployment/01-Deployment-Plan.md).

## Pages

| Route | Who | What |
|---|---|---|
| `/`, `/overseas`, `/search` | Everyone | NZ and overseas ideas, place and sample-flight search |
| `/plan` | Everyone | AI trip planner (sample replies until AI is turned on), hand-off to a quote request |
| `/enquiry` | Everyone | Quote request; names as on passport |
| `/login`, `/signup`, `/account` | Clients | Sign in, account, data download, account deletion |
| `/trips`, `/trips/[id]` | Clients | Own trips only: quote options, deposit (test mode), messages, reminders |
| `/advisor/*` | Advisors | Dashboard, enquiries, approvals, disruption watch, quote builder, assistant answers, email outbox |
| `/legal` | Everyone | Policy placeholders (lawyer review needed) |

## How it fits together

- **Data:** `src/lib/server/db` (connection, migrations, seed) and `src/lib/server/repo/*` (all SQL). Site content lives in the database too (`repo/catalog.ts`, `repo/plan-questions.ts`, `repo/faqs.ts`); `data/*.json` is only the first-start content. Money is stored in cents, times in UTC.
- **API:** `src/app/api/**/route.ts`, all wrapped by `route()` in `src/lib/server/http.ts`: same-origin check on writes, zod validation shared with the forms (`src/lib/validation.ts`), one error shape `{ error, fields }`, rate limits.
- **Auth:** scrypt passwords, database sessions in an HttpOnly cookie. `src/proxy.ts` redirects signed-out visitors; the real checks are in each page and API route.
- **AI:** `src/lib/server/ai/*`. Structured output checked with zod, daily request cap, and a sample reply whenever AI is off or fails. AI output is always labelled as a draft.
- **Integrations:** payments, email and flight status sit behind small adapters (`src/lib/server/integrations/payments.ts`, `email.ts`, `flight-status.ts`). Only test/mock versions exist; email goes to the outbox at `/advisor/outbox`.
- **Trip assistant:** `src/lib/kb.ts` answers from the FAQ table in under 2 ms. Advisors edit answers at `/advisor/faqs`.

More: [docs/SETUP.md](docs/SETUP.md) · [docs/ADVISOR-GUIDE.md](docs/ADVISOR-GUIDE.md) · [docs/PRIVACY.md](docs/PRIVACY.md) · [docs/LAUNCH-CHECKLIST.md](docs/LAUNCH-CHECKLIST.md)

## Credits

Place search © OpenStreetMap contributors (ODbL) via Photon. Descriptions from Wikipedia (CC BY-SA). Photos from Wikimedia Commons (authors and licences shown on the home page) and Unsplash.
