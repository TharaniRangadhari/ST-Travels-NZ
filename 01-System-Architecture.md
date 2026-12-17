# System Architecture (High-Level Design)

| | |
|---|---|
| Version | 1.0 · 10/12/2026 |
| Related | [Detailed Design](02-Detailed-Design.md), [Database Design](03-Database-Design.md), [API Specification](04-API-Specification.md), [Security Design](06-Security-Design.md) |

## 1. Overview

TS Trip Hub is one Next.js application that serves the public website, the client area, the advisor workbench and a JSON API. Data is in SQLite on the server's disk. AI, payments, email and flight status are reached through adapters, each with a test or mock version.

```mermaid
flowchart LR
  subgraph Browser
    V[Visitor / Client]
    A[Advisor]
  end
  subgraph App["Next.js 16 app (one Node 24 process)"]
    P[src/proxy.ts<br/>sign-in redirect]
    SC[Server pages<br/>app/**/page.tsx]
    CC[Client components<br/>forms, chat, planner]
    API[API routes<br/>app/api/**/route.ts]
    SRV[Server library<br/>lib/server]
  end
  DB[(SQLite<br/>.data/trip-hub.db)]
  AI[Claude API]
  PAY[Payment provider<br/>test adapter]
  MAIL[Email provider<br/>outbox adapter]
  FLT[Flight-status feed<br/>mock adapter]
  GEO[Photon · Open-Meteo · Wikipedia]
  CRON[Host scheduler<br/>hourly]

  V & A --> P --> SC
  CC -- fetch JSON --> API
  SC --> SRV
  API --> SRV
  SRV --> DB
  SRV --> AI
  SRV --> PAY
  SRV --> MAIL
  SRV --> FLT
  SRV --> GEO
  CRON -- POST /api/cron/maintenance --> API
```

## 2. Technology stack

| Layer | Choice | Why |
|---|---|---|
| Framework | Next.js 16.5 (App Router, Turbopack), React 19 | Pages, server rendering and API in one deployable |
| Language | TypeScript 7 (strict) | One language end to end; types shared by forms and API |
| Styling | Tailwind CSS 4 | Design tokens in `src/app/globals.css` |
| Validation | zod 4 | One schema per form, used by both the browser and the server (`src/lib/validation.ts`) |
| Database | SQLite via `node:sqlite` | No database server to run; synchronous local reads; numbered migrations |
| AI | Claude API (`@anthropic-ai/sdk`), model `claude-opus-5-5` | Planner drafts, quote intros, client messages; structured JSON output |
| Testing | Vitest (unit), Playwright + axe (API, e2e, accessibility, UI automation) | See [Test Strategy](../05-Testing/01-Test-Strategy-and-Plan.md) |
| CI | GitHub Actions | Type check, unit tests, both Playwright suites on every push and pull request |

## 3. Logical layers

| Layer | Folder | Responsibility | Rule |
|---|---|---|---|
| Presentation | `src/app/`, `src/components/` | Pages and interactive components | No SQL; client components talk only to `/api` |
| API | `src/app/api/**/route.ts` | Input validation, auth, rate limits, JSON errors | Every handler wrapped in `route()`; writes need the same origin |
| Domain and data | `src/lib/server/repo/*` | All SQL and business rules | Only place that touches tables |
| Infrastructure | `src/lib/server/db`, `crypto.ts`, `log.ts`, `integrations/*` (payments, email, flight status), `ai/*`, `src/instrumentation.ts` | Connection, migrations, adapters, logging, start-up checks | Adapters chosen by environment settings |
| Shared | `src/lib/*.ts` | Types, formatting, validation, pure helpers | Safe to import in the browser |

## 4. Key design decisions

| # | Decision | Alternatives | Reason |
|---|---|---|---|
| D1 | One Next.js app for site, workbench and API | Separate SPA and API | One deploy, shared types, server rendering for speed and SEO |
| D2 | SQLite with numbered migrations | Postgres | Small agency, one server; zero operations; easy to move later because SQL lives in one folder |
| D3 | AI behind a draft-and-approve queue | AI replies directly | Consumer Guarantees Act (LR-01) and accuracy |
| D4 | Planner question bank in the database | Hard-coded samples | Advisors can edit checked answers; works when AI is off |
| D5 | Site content (airports, destinations, NZ places, featured lists) in the database | Constants in code | One source of truth; editable later without a code change |
| D6 | Adapters with test and mock versions | Wait for providers | Complete, testable product before contracts are signed |
| D7 | Database sessions with hashed tokens | JWTs | Instant sign-out and revocation |
| D8 | Passport numbers encrypted in the app (AES-256-GCM) | Database encryption only | Protects backups and copies too |
| D9 | Chat panel loaded on first open | Bundled on every page | Less JavaScript on first load (home page speed) |
| D10 | `src/` layout; adapters grouped under `integrations/` | Code folders at the root | Keeps application code apart from config and tooling; the provider code to replace at launch is in one place |
| D11 | Container image from Next.js standalone output, with `/api/health` and start-up checks | Copy the repository and `npm start` | Small image (about 31 MB of app files), non-root, health-checked; a bad setting or migration fails the deploy, not a client's request |

## 5. Deployment view

```mermaid
flowchart TB
  U[Users] -->|HTTPS| H[Host: Node 24, persistent disk]
  H --> N[next start]
  N --> F[(.data/trip-hub.db + WAL)]
  S[Scheduler: hourly] -->|Bearer CRON_SECRET| N
  B[Daily backup] --> F
```

One Node process (the Docker image in `Dockerfile`, or `npm start`) on a host with a persistent disk, in an NZ or agreed region (NFR-08). `deploy/compose.yaml` runs the app with a volume for the database and a small scheduler container for the hourly job. Load balancers and monitors use `GET /api/health`. See [Deployment Plan](../06-Deployment/01-Deployment-Plan.md).

## 6. Quality attributes

| Attribute | How it is achieved |
|---|---|
| Security | Role checks on every endpoint, same-origin writes, CSP and security headers, rate limits, encrypted passport data |
| Privacy | Minimum data, masking, export, deletion, purge after trips |
| Performance | Server rendering, optimised AVIF/WebP images, lazy chat panel, cached place search |
| Accessibility | Semantic HTML, labelled controls, visible focus, contrast ≥ 3:1 for borders, axe checks in tests |
| Maintainability | Layers above, typed shared schemas, tests for every fixed defect |
| Testability | Isolated test server and database, mock adapters, case numbers in test names |
