# Development Guide

| | |
|---|---|
| Version | 1.0 · 10/12/2026 |
| Quick start | [README](../../README.md) · environment settings: [Configuration Guide](03-Configuration-Guide.md) · hosting: [docs/SETUP.md](../../docs/SETUP.md) |

## 1. Prerequisites

- Node.js 24 (uses the built-in `node:sqlite`).
- npm.
- For browser tests locally: Microsoft Edge (already installed on Windows); CI downloads Chromium.

## 2. First run

```powershell
npm install
npm run dev
```

Open http://localhost:3000. The first start creates `.data/trip-hub.db` with site content and demo data. Demo sign-ins (made-up accounts) are listed at the top of `src/lib/server/db/seed.ts`. Start again from scratch with `npm run db:reset`.

## 3. Project structure

| Folder | Contents |
|---|---|
| `src/app/` | Pages (`page.tsx`), layouts, API routes (`src/app/api/**/route.ts`), error pages, sitemap, robots, icons |
| `src/components/` | Shared UI: header, footer, search, trip assistant, forms, badges |
| `src/lib/` | Browser-safe helpers and types (formatting, validation, places, geo, knowledge base) |
| `src/lib/server/` | Server-only code: `db/`, `repo/`, `auth/`, `ai/`, `integrations/` (payments, email, flight status), crypto, logging, settings |
| `src/instrumentation.ts`, `src/proxy.ts` | Start-up checks and render error logging; sign-in redirects |
| `data/` | First-start content: help answers, catalog, planner question bank |
| `public/` | Static files (hero photo) |
| `scripts/dev/` | Test database reset, speed check, chat check, coverage report |
| `scripts/ops/` | Server tasks: database backup, make an advisor |
| `deploy/`, `Dockerfile`, `.dockerignore` | Production image and an example compose file (app + hourly scheduler) |
| `tests/` | `unit/` (Vitest), `e2e/` (Playwright API and journeys), `automation/` (Playwright page objects), `smoke/` (release check) |
| `docs/` | Operational guides (setup, advisor guide, privacy, launch checklist, coverage, performance) |
| `Documents/` | SDLC documents (this set) |

## 4. Commands

| Command | What it does |
|---|---|
| `npm run dev` | Development server on port 3000 |
| `npm run build` / `npm start` | Production build and server |
| `npm run typecheck` | TypeScript check |
| `npm test` | Unit tests |
| `npm run test:e2e` | API, journey, keyboard and accessibility tests (own server on port 3100, fresh database) |
| `npm run test:automation` | UI automation suite |
| `npm run test:smoke` | Read-only release check; `SMOKE_BASE_URL` points it at a deployed site |
| `npm run test:all` | Type check, unit tests and all Playwright suites |
| `npm run test:coverage` | Regenerates `docs/TEST-COVERAGE.md` and the traceability matrix |
| `npm run perf` | Throttled phone speed check against a running production build |
| `npm run test:chat` | Trip assistant phrasing check against a running server |
| `npm run db:reset` | Deletes the local database |
| `npm run db:backup` | Consistent backup with an integrity check |
| `npm run db:make-advisor -- <email>` | Gives a signed-up account the advisor role |

## 5. How to…

**Add an API endpoint**
1. Add the zod schema to `src/lib/validation.ts`.
2. Add repository functions in `src/lib/server/repo/`.
3. Create `src/app/api/<path>/route.ts`: `export const POST = route(async (request) => { const user = await requireApiAdvisor(); const input = await readJson(request, schema); … audit(…); return Response.json(…, { headers: noStore }); })`.
4. Add the endpoint to the "every endpoint" lists in `tests/e2e/api.spec.ts` and to the [API Specification](../03-Design/04-API-Specification.md).

**Change the database**
1. Append a migration with the next number to `src/lib/server/db/migrations.ts`.
2. If it adds content, add data to `data/*.json` and a block to `seedReference()`.
3. Restart the dev server (the connection is kept between hot reloads, so migrations run on restart).
4. Update the [Database Design](../03-Design/03-Database-Design.md).

**Add a planner question without code:** use `/advisor/plan-questions`. To change the first-start set, edit `data/plan-questions.json`.

**Add a page**
1. Add `src/app/<path>/page.tsx` with `metadata`.
2. If it reads the database, call `await connection()`.
3. Add a page object in `tests/automation/pages` and at least one spec.

## 6. Debugging tips

- AI is off by default: the planner answers from the question bank and drafts use samples. Set `AI_ENABLED=1` and a key (or `ant auth login`) to try Claude.
- Emails go to the outbox: `/advisor/outbox`.
- The e2e server keeps its own database (`.data/e2e.db`) and build folder (`.next-e2e`), so it never touches your dev data.
- A failed Playwright test keeps a trace: `npx playwright show-trace test-results/<test>/trace.zip`.
