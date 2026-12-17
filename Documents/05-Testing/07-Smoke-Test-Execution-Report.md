# Smoke Test Execution Report

| | |
|---|---|
| Release candidate | **0.1.0-rc6** (rc5 + https headers at run time, faster first search for unlisted places, launch guard) |
| Date | 15/12/2026 (NZ) |
| Build | `NEXT_OUTPUT=standalone next build`: the same production build the Dockerfile makes, run as `node server.js` |
| Environment | Local Windows 11 PC, Node 24; server on port 3200 behind a local **https** front end on 3443 (self-signed certificate, `SITE_URL=https://localhost:3443`); demo data; place warm-up on; AI off; test, outbox and mock adapters |
| Suite | `tests/smoke/smoke.spec.ts`, 19 checks, Microsoft Edge, 1 worker |
| Result | **19 passed · 0 failed · 0 skipped** in 23.6 s · **Go for staging** |
| Visual report | **[Smoke-Test-Report.html](Smoke-Test-Report.html)**: summary, charts and the full case table (regenerate with `npm run test:smoke:report`) |

## 1. Executed test cases

| ID | Test case | Area | Affected areas if it fails | Result | Time |
|---|---|---|---|---|---|
| SMK-01 | Health check reports the server and database as healthy | Platform | `/api/health`, database connection and migrations, start-up hook | ✓ Passed | 0.1 s |
| SMK-02 | Security headers are sent; framework not advertised | Security | Every page: CSP, framing, sniffing, referrer, HSTS | ✓ Passed | 0.1 s |
| SMK-03 | robots.txt, sitemap and icon are served | Platform | Search engine listing, browser tabs | ✓ Passed | 0.1 s |
| SMK-04 | Unknown pages answer 404 with the friendly page | Platform | Not-found page and status codes | ✓ Passed | 1.8 s |
| SMK-05 | `/` loads without errors | Public pages | Home page, layout, header, footer, scripts | ✓ Passed | 1.9 s |
| SMK-05 | `/overseas` loads without errors | Public pages | Overseas page | ✓ Passed | 1.5 s |
| SMK-05 | `/plan` loads without errors | Public pages | Trip planner page | ✓ Passed | 1.4 s |
| SMK-05 | `/enquiry` loads without errors | Public pages | Quote request form | ✓ Passed | 1.5 s |
| SMK-05 | `/legal` loads without errors | Public pages | Terms and privacy | ✓ Passed | 0.9 s |
| SMK-05 | `/login` loads without errors | Public pages | Sign-in page | ✓ Passed | 1.0 s |
| SMK-05 | `/signup` loads without errors | Public pages | Create-account page | ✓ Passed | 1.2 s |
| SMK-06 | Search shows a place, and sample flights are labelled as samples | Search | `/search` places and flights, Photon and Wikipedia lookups, sample-fare label | ✓ Passed | 2.5 s |
| SMK-07 | Planner answers a starter question from the question bank | Trip planner | `/plan`, question bank, `/api/plan` | ✓ Passed | 1.1 s |
| SMK-08 | Trip assistant opens and answers a question | Trip assistant | Chat launcher, lazily loaded panel, `/api/chat`, help answers | ✓ Passed | 1.9 s |
| SMK-09 | Public APIs answer | Public APIs | `/api/plan`, `/api/faqs`, `/api/chat` | ✓ Passed | 0.1 s |
| SMK-10 | Private pages send signed-out visitors to sign in | Access control | Redirects for `/trips`, `/account`, `/advisor` | ✓ Passed | 1.0 s |
| SMK-11 | Private APIs refuse visitors, other sites and missing secrets | Access control | Role and same-origin checks, cron secret | ✓ Passed | 0.1 s |
| SMK-12 | A client can sign in and see their trips | Client area | Sign-in, sessions, `/trips`; clients refused from the workbench | ✓ Passed | 1.1 s |
| SMK-13 | An advisor can open the workbench | Advisor workbench | Dashboard, enquiries, approvals, planner questions | ✓ Passed | 2.3 s |

Over https, SMK-02 also checked HSTS (`max-age=63072000; includeSubDomains; preload`) and SMK-12 checked the session cookie is `__Host-tth_session` with Secure, HttpOnly, `Path=/` and no Domain. A first rc6 build failed SMK-02 over https (the proxy replaced the main CSP, D-22); it was fixed and rebuilt before this run.

### Extra release checks (run alongside the suite)

| Check | Result |
|---|---|
| Server starts, migrates (schema 4/4) and logs `Ready` with the version | Pass |
| Background place warm-up after start-up | Pass: 14 of 14 featured places loaded in 15 s |
| Server log during the run | Pass: no errors; four expected test-setting warnings (I-02); the "not https" warning is gone |
| Launch guard: `REQUIRE_LAUNCH_READY=1` with test settings | Pass: logs each unready setting and exits with code 1 (no half-started server) |
| First search for places we don't hold, empty cache (Ohakune, Twizel, Kaikohe, Greymouth) | Pass: heading in 0.7–2.4 s (Wanaka was 6.3 s on rc3) |
| Full regression (e2e 61, automation 36, smoke 19) | Pass: 116 of 116 (2 automation failures in a run shared with builds were environmental; the automation suite re-run alone passed 36/36) |
| No hydration errors when an extension adds attributes to `<html>`/`<body>` (dev server, `/`, `/overseas`, `/plan`) | Pass: 0 errors (3 without the fix) |
| `POST /api/cron/maintenance` with the secret (rc1) | Pass: returns counts |
| `npm run db:backup` against the running database (rc1) | Pass: integrity ok |
| `npm run db:make-advisor` with an unknown email (rc1) | Pass: refuses, exit code 1 |

## 2. Issue I-01: slow place search (fixed in rc3)

**Cause.** A place page did all its outside lookups in a row before showing anything: find the place (Photon, about 3 s that day, up to 8 s with the backup service), the Wikipedia summary, then Wikipedia's nearby sights.

**Fix.**
1. Home page place cards carry their location (migration 4 adds coordinates to `nz_places`), so they need no lookup.
2. Typed names we already know (NZ places, and the 40 airport towns) are answered from our own tables.
3. The Wikipedia summary is waited for at most 1.5 s; a slow answer still fills the cache for the next visitor.
4. Nearby sights and "Not the right …?" stream in after the main card, with a loading placeholder.
5. Overlapping requests for the same place share one outside call.
6. In production, featured places are fetched in the background at start-up (`WARM_PLACES=1`).

**Result, empty cache, production build (time until the heading shows):**

| Page | Before (rc2) | After (rc3) |
|---|---|---|
| Kaikōura from the home page card | over 5 s (regression test failed) | 0.75 s |
| Hokitika (typed) | 5.0 s | 1.2 s |
| Nadi (typed) | 6.2 s | 1.1 s |
| Rarotonga (typed), content shown (LCP) | about 7.0 s (rc1) | 1.6 s |
| Wanaka (typed, not in our tables) | 7.0 s | 6.3 s first time, 0.4 s after |

The automation test that failed every time ("a place card opens that place's search page") now passes; the full regression run is 116 of 116.

## 3. Issues and impacted areas

| ID | Severity | Issue | Status | Impacted areas |
|---|---|---|---|---|
| I-01 | Medium | Cold place search slow (5–7 s before content) | **Fixed in rc3** (D-19) | `/search` place pages, home place cards, assistant place links |
| I-02 | High (launch blocker, known) | Test payments, outbox email and mock flight status are the only adapters; demo data and https are deployment settings | **Guarded in rc6**: with `REQUIRE_LAUNCH_READY=1` the live server will not start until every one is real. Still open: needs the owner's choice of payment, email and flight-status providers and hosting | Deposits, all emails, disruption alerts, HSTS and secure cookies |
| I-03 | Medium | Production build broke after moving code into `src/` | Fixed (D-18) | Home hero, whole build |
| I-04 | Medium | Flaky unit test used the live place service | Fixed (D-17) | Test reliability only |
| I-05 | Low | HSTS and `__Host-` cookie not verifiable over http | **Verified in rc6** over local https; found and fixed D-21 (production images never sent HSTS) and D-22 on the way. Re-run on staging with its real certificate | Session and transport security |
| I-06 | Low | Places we don't hold (e.g. Wanaka) waited for Photon on the first visit (about 6 s on a slow day) | **Fixed in rc6**: Open-Meteo is asked too after 1.2 s and an exact match is used; the nearby section still streams in later | Typed searches for less common places |
| I-07 | Low | Hydration error in the developer overlay when a browser extension adds attributes to `<html>`/`<body>` (reported 14/12) | **Fixed in rc5**: `suppressHydrationWarning` on those two elements only | Every page in browsers with such extensions (developer overlay only; visitors saw nothing) |
| I-08 | Low | A visitor leaving mid-stream was logged as `Render failed` (D-20) | **Fixed in rc4** | Server logs and alerting |

## 4. Impact summary by area

| Area | Status | Release risk |
|---|---|---|
| Platform (health, start-up, logs, headers, https) | All pass, including HSTS and the secure cookie over https | Low |
| Public pages | All pass, no console errors or broken files | Low |
| Search | Pass; known and unlisted places fast | Low |
| Planner and question bank | Pass | Low |
| Trip assistant | Pass | Low |
| Access control | All pass | Low |
| Client area and advisor workbench | Pass (read-only checks) | Low |
| Payments, email, flight status | Not testable with test adapters (I-02) | High until providers are added |
| Operations (backup, maintenance job, advisor role) | Pass | Low |

## 5. Recommendation

**Release candidate 0.1.0-rc6 is fit for staging.** Before production: choose and connect the payment, email and flight-status providers and the host (I-02), set `REQUIRE_LAUNCH_READY=1` on the live site so it cannot start with test settings, and re-run this suite on staging over its real https certificate with real smoke accounts.

## 6. How to repeat

```powershell
npm run test:smoke:report
```

Over local https (self-signed certificate; never set this for a real site):

```powershell
$env:SMOKE_BASE_URL = "https://localhost:3443"; $env:SMOKE_IGNORE_HTTPS_ERRORS = "1"; npm run test:smoke:report
```

```powershell
$env:SMOKE_BASE_URL = "https://staging.example"; npm run test:smoke:report
```

Without `SMOKE_BASE_URL` the suite starts its own test server with demo data. Full regression results: [Test Summary Report](02-Test-Summary-Report.md).
