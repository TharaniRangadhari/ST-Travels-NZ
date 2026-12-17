# Test Strategy and Test Plan

| | |
|---|---|
| Version | 1.0 · 10/12/2026 |
| Test cases | 352 cases in *ST_Travels_NZ_Test_Cases.pdf*, held in `tests/test-cases.json` |
| Traceability | [Traceability Matrix](../02-Requirements/03-Requirements-Traceability-Matrix.md), [docs/TEST-COVERAGE.md](../../docs/TEST-COVERAGE.md) |

## 1. Objectives

- Prove every Must requirement before go-live; fix or consciously defer every failure.
- Prove the server enforces the rules (roles, owners, amounts, validation), not just the forms.
- Prove AI is always labelled and never states prices or rules as fact.
- Keep the suites fast and repeatable so they run on every change.

## 2. Scope

**In scope:** functional behaviour, API rules and security controls, accessibility (WCAG 2.1 AA), keyboard use, localisation, privacy behaviours, speed baseline, the UI journeys of visitors, clients and advisors.

**Out of scope until providers exist:** live payments, webhooks and refunds; email deliverability (SPF, DKIM, DMARC); real flight feeds; hosting, uptime and backup restore (tested at deployment).

## 3. Test levels

| Level | Tool | Folder | What it covers | When it runs |
|---|---|---|---|---|
| Static | TypeScript | — | Types across browser and server | Every change, CI |
| Unit and integration | Vitest | `tests/unit` | Validation, formatting, crypto, rate limits, repositories against a real temporary SQLite database, reminders, place search (stubbed network), question bank and planner fallback | Every change, CI |
| API | Playwright request | `tests/e2e/api.spec.ts` | Every endpoint's access rules, cross-site blocking, validation, deposits, approvals, question bank | CI |
| End-to-end journeys | Playwright | `tests/e2e` | Enquiry → quote → deposit; draft → edit → approve; messages; public pages | CI |
| Accessibility | axe + Playwright | `tests/e2e`, `tests/automation` | Serious and critical WCAG 2.1 AA issues on key pages | CI |
| Keyboard | Playwright | `tests/e2e/keyboard.spec.ts` | Tab order, visible focus, no traps, menu and assistant by keyboard | CI |
| UI automation | Playwright, page objects | `tests/automation` | Navigation, home, planner, search, enquiry, assistant, client trips, advisor question bank | CI |
| Smoke | Playwright | `tests/smoke` | 19 read-only checks: health, headers, public pages without console errors, planner and assistant, access control, sign-in | Every build in CI, and after every deployment against the live site; `npm run test:smoke:report` adds a visual HTML report |
| Performance | Playwright with throttling | `scripts/dev/perf-check.mjs` | LCP, CLS, blocking time on a slow phone | Before release |
| Manual | People | [UAT Plan](06-UAT-Plan.md) | Screen reader, real phones, advisor acceptance, AI answer review, legal text | Before go-live |

## 4. Test environment

- Each Playwright run starts its own server on port 3100 with a fresh database (`.data/e2e.db`) and build folder (`.next-e2e`), demo data, AI off and mock adapters. CI tests a production build.
- Unit tests get a temporary seeded database per test file.
- Each automation test appears as a different visitor address so rate limits don't spill between tests.
- Browsers: Edge locally, Chromium in CI, desktop viewport; mobile viewport for responsive checks.

## 5. Test data

Synthetic only: demo people, clearly fake passport numbers (`TEST…`), test-mode payments with a "declined card" option, mock flight changes. No real passport or card data anywhere.

## 6. Entry and exit criteria

| | Criteria |
|---|---|
| Entry | Feature merged to the branch; type check passes; test data available |
| Exit (each change) | All automated suites green in CI |
| Exit (release) | All Must cases pass or are consciously deferred; no open critical or high defects; accessibility checks pass including the manual pass; AI evaluation pass mark met; UAT signed |

## 7. Defect management

Logged in the [Defect Log](03-Defect-Log.md) with severity (Critical, High, Medium, Low), steps, fix and the regression test that now guards it. Every fixed defect gets a test that fails without the fix.

## 8. Roles

| Role | Responsibility |
|---|---|
| Builder and QA | Write and maintain automated tests, triage failures, report |
| Advisors | UAT, review question bank and help answers, judge AI answers |
| Product owner | Accept exit criteria and sign off |

## 9. Schedule

Tests are written with each feature (W4–W8), automation completed W8–W11, UAT and the manual passes in W11–W12.

## 10. Risks to testing

| Risk | Mitigation |
|---|---|
| Rate limits make tests interfere | Distinct visitor address per test; rate-limit tests run last |
| Dev-server compile time makes first requests slow | Longer timeouts on first AI and draft steps; CI uses a production build |
| Providers not chosen | Mock adapters with the same interfaces; provider tests listed as open |
