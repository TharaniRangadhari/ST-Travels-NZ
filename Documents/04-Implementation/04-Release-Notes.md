# Release Notes

## Version 0.1.0 (pre-release), 10/12/2026

First complete build of TS Trip Hub, running with test and mock adapters. Not yet deployed.

### Website
- Home (travel within Aotearoa) with NZ places, photo credits and popular domestic routes; Overseas page with popular destinations and before-you-go advice.
- Place search (OpenStreetMap via Photon, Wikipedia summaries) and sample flights, clearly labelled as not live prices.
- Quote request form with server-side checks (dates, travellers, passport expiry, date of birth).
- Trip assistant chat: answers from advisor-edited help answers, flight and place cards; its panel now loads only when first opened.
- Legal page with placeholder text for the lawyer; 404, 403 and error pages; sitemap, robots, social preview image.

### Trip planner
- **New: planner question bank in the database.** Starter questions ("Try one of these") come from it and are answered with advisor-checked answers, labelled "From our advisors' answers".
- AI drafts other questions when switched on; when off, typed questions that match the bank get its answer, otherwise the planner offers bank questions and an advisor.
- Hand-over to an advisor carries the request into the quote form.

### Client area
- Sign-up, sign-in, my trips, trip page with quote options, deposit (test mode, declined-card path, charged once on retry), messages, account export and deletion.
- Reminder emails 3 days before each due item, sent once.

### Advisor workbench
- Dashboard, enquiries inbox (status tabs, assign, build quote), quote builder (cents-accurate totals, AI-drafted intro), approvals (edit, approve and send, reject), disruption watch (check now, draft message, mark handled), email outbox, assistant answers editor.
- **New: Planner questions** page to add, edit, review, feature or retire question bank entries.

### Data and platform
- SQLite with three migrations; site content (airports, destinations, NZ places, featured lists) moved from code into the database; content tables fill themselves on upgrade.
- Passport numbers encrypted (AES-256-GCM), masked, purged 30 days after trips.
- Security headers, same-origin checks on writes, rate limits, audit log.

### Quality
- Unit tests (Vitest), API and journey tests, keyboard and accessibility tests (Playwright with axe), and a new UI automation suite with page objects (`tests/automation`); both browser suites run in CI.
- Traceability: case numbers in test titles; coverage report and traceability matrix generated.
- Speed: optimised images and a lazily loaded chat panel (see the [performance report](../05-Testing/04-Performance-Test-Report.md)).

### Production readiness
- Code moved to the Next.js `src/` layout; provider adapters grouped under `src/lib/server/integrations/`; scripts split into `scripts/dev` and `scripts/ops`.
- `GET /api/health` (database and schema check) for monitors and Docker.
- Start-up hook: settings checked and the database migrated before the first request; warnings for risky production settings.
- Structured JSON logs in production; 500 errors carry a reference that matches the log line.
- Dockerfile (standalone build, non-root user, health check), `.dockerignore`, `deploy/compose.yaml` with an hourly scheduler.
- `npm run db:backup` and `npm run db:make-advisor` (no `sqlite3` tool needed); Node version pinned (`engines`, `.nvmrc`).
- New smoke suite (`tests/smoke`, 19 checks), run in CI and after each deployment; `npm run test:smoke:report` also writes a visual HTML report (summary, charts, case table with affected areas).

### Faster place search (0.1.0-rc3)
- Home page place cards link with their location (migration 4 adds coordinates to the NZ places), and typed names we know are answered from our own tables: content shows in about 1 s instead of 5–7 s on an empty cache.
- Nearby sights stream in after the main card; the Wikipedia summary is waited for at most 1.5 s.
- Featured places are fetched in the background at production start-up (`WARM_PLACES`).
- A visitor leaving a page while a section is still streaming in is no longer logged as a server error (0.1.0-rc4, D-20).

### 0.1.0-rc7
- The trip planner never gives an answer about one country to a question about another: "visa rules for Japan" now gets the general visa answer, not the USA one (D-23).
- Header reads "by ST Group of Companies".
- New captioned product demo video (`npm run demo:video`).

### 0.1.0-rc6
- HSTS and `upgrade-insecure-requests` are now sent by production images: they follow `SITE_URL` when the server starts instead of when the image is built (D-21, D-22).
- Typed searches for places we don't hold no longer wait out a slow Photon: after 1.2 s the backup place service is asked too, and an exact match from it is used (I-06).
- New `REQUIRE_LAUNCH_READY=1` for the live site: the server refuses to start while any test or demo setting remains (I-02 guard).
- No hydration error in the developer overlay when a browser extension adds attributes to the page (rc5).

### Fixed in this release
See the [Defect Log](../05-Testing/03-Defect-Log.md) (D-01 to D-23).

### Known limitations
- Payments, email and flight status use test, outbox and mock adapters.
- Not built: admin role, password reset, document upload, itinerary PDF, booking import, SMS, reminder opt-out, reporting, proposed FR-14 to FR-19.
- Legal pages contain placeholders until reviewed by a lawyer.
