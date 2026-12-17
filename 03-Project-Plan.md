# Project Plan

| | |
|---|---|
| Version | 1.0 · 10/12/2026 · Draft |
| Method | Phased 12-week plan with a sign-off gate between phases; iterative delivery inside the Build and Test phases |

## 1. Phases and gates

| # | Phase | Weeks | Exit gate (checked by a person) | Status |
|---|---|---|---|---|
| 1 | Plan | W1–2 | Validated problem, MVP brief, 25–30 user stories, lawyer-checked rule list, data-access decision | Brief and stories done; lawyer review and data-access decision open |
| 2 | Design | W2–3 | Flows, UI, data model, AI design note; prototype tested with 5 clients and 2 advisors | Design done; prototype sessions with real users open |
| 3 | Build | W3–8 | Client planner, advisor workbench, payments, reminders, first disruption watch | Done with mock and test adapters |
| 4 | Test and automate | W4–11 | ~100 test cases, accessibility, security and AI evaluation; Playwright and API suites in CI | Unit, API, e2e and UI automation suites passing; manual and provider tests open |
| 5 | Deploy | W11–12 | NZ-hosted app, UAT with advisors and 5–10 pilot clients, signed go-live checklist | Not started (needs hosting and providers) |
| 6 | Maintain | W12 on | Monitoring, weekly feedback triage, monthly rule-change checks | Runbook written |

## 2. Work breakdown

| Area | Main items | Requirements |
|---|---|---|
| Accounts and access | Sign-up, sign-in, roles, sessions, rate limits | FR-01, NFR-01 |
| Enquiries | Quote request form, advisor inbox, assignment and status | FR-02, FR-19 (proposed) |
| Travellers and privacy | Passport encryption, masking, export, deletion, retention | FR-03, NFR-02, LR-03 |
| Trip planner | Chat, question bank, AI drafting, hand-off to an advisor | FR-04, AI-01 to AI-07 |
| Quotes | Quote builder in NZD with supplier terms; AI-drafted intro | FR-05 |
| Approvals | Draft queue, edit, approve or reject, audit trail | FR-06, LR-01 |
| Payments | Deposit in test mode, idempotency, declined cards | FR-07, NFR-03 |
| Reminders | Hourly emails 3 days before due | FR-08 |
| Disruption watch | Flight-status check, alerts, drafted client message | FR-09 |
| Localisation | NZD, dd/mm/yyyy, macrons, time zones | FR-11 |
| Website | Navigation, home, overseas, search, legal, 404 and 403 | WS-01 to WS-39 |
| Help | Trip assistant and editable help answers | FR-17 |

## 3. Responsibilities (RACI)

R = responsible, A = accountable, C = consulted, I = informed.

| Activity | Product owner | Advisors | Builder and QA | Lawyer |
|---|---|---|---|---|
| Scope and priorities | A | C | R | I |
| Requirements and stories | A | C | R | C |
| Design | A | C | R | I |
| Build | I | I | A/R | I |
| Testing and automation | I | C | A/R | I |
| Assistant answers and question bank content | A | R | C | C |
| Legal pages and rules list | A | C | I | R |
| UAT | A | R | C | I |
| Go-live decision | A/R | C | C | C |

## 4. Communication

| What | When | Who |
|---|---|---|
| Progress update and demo | Weekly | Builder and QA → owner and advisors |
| Gate review | End of each phase | Owner, builder |
| Feedback triage | Weekly after launch | Owner, an advisor, builder |
| Rule-change check | Monthly | An advisor, approved by the owner (LR-07) |

## 5. Tools

| Need | Tool |
|---|---|
| Source and CI | Git, GitHub Actions (`.github/workflows/ci.yml`) |
| AI coding and drafting | Claude Code; Claude API in the product |
| Unit tests | Vitest |
| API, browser, accessibility and UI automation | Playwright with axe |
| Speed | `npm run perf` (Playwright with network and CPU throttling) |
| Test management | `tests/test-cases.json` and generated `docs/TEST-COVERAGE.md` |

## 6. Open decisions

Listed in [docs/LAUNCH-CHECKLIST.md](../../docs/LAUNCH-CHECKLIST.md): payment, email and flight-status providers, hosting region, Claude account, legal text, brand, and which proposed requirements (FR-14 to FR-19, LR-08) join the MVP.
