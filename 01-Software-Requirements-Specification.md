# Software Requirements Specification (SRS)

| | |
|---|---|
| Version | 1.0 · 10/12/2026 · Draft |
| Sources | *Requirements Document (ST Trip Hub)* (FR, AI, NFR, LR) and *Website Functional Requirements* (WS), both 22/11/2026 |
| Priority | MoSCoW: Must, Should, Could. *Proposed* = waiting for the owner's decision |
| Status key | **Built** = in the app and tested · **Partial** = core built, named gaps · **Mocked** = works with a test or mock adapter until a provider is chosen · **Not built** |

## 1. Introduction

TS Trip Hub lets clients plan trips, request quotes, pay deposits and get reminders, and lets advisors build quotes, approve AI drafts and handle disruptions. **AI drafts; a person approves anything a client sees.**

### 1.1 Users and roles

| Role | Can do | Can see |
|---|---|---|
| Visitor | Browse, search, plan with the planner, use the assistant, request a quote, sign up | Public pages |
| Client | Everything a visitor can, plus view their trips, choose a quote option, pay a deposit, message their advisor, export or delete their data | Their own trips and travellers only |
| Advisor | Workbench: enquiries, quotes, approvals, alerts, outbox, assistant answers, planner questions | All trips, with every approval in the audit log |
| Admin | Users, templates, rules, reports | *Not built: no admin role yet* |

### 1.2 Definitions

| Term | Meaning |
|---|---|
| Draft | Text written by AI (or a template) that no client sees until an advisor approves it |
| Question bank | Planner questions with answers written or checked by advisors, stored in the database |
| Help answers | The trip assistant's FAQ store, edited by advisors |
| Sample fare | An illustrative flight price, labelled as not live |

## 2. Functional requirements

| ID | Requirement | Priority | Status | Where it lives | Notes |
|---|---|---|---|---|---|
| FR-01 | Clients, advisors and admins sign in with separate roles; one client never sees another's trip | Must | Partial | `src/lib/server/auth`, `requireApiUser/Advisor`, `canViewTrip` | Client and advisor built; admin role not built; password reset not built |
| FR-02 | Client submits an enquiry with destination, dates, travellers and preferences | Must | Built | `/enquiry`, `POST /api/enquiries` | Server checks dates, passport expiry and dates of birth |
| FR-03 | Traveller name as on passport, passport expiry and preferences; passport numbers encrypted and masked | Must | Partial | `src/lib/server/crypto.ts`, `travellers` table | Encryption, masking and purge built; clients can't yet add or edit passport numbers; preferences not stored |
| FR-04 | AI planner drafts an itinerary, labels it a draft and hands over to an advisor | Must | Built | `/plan`, `POST /api/plan`, `src/lib/server/ai/planner.ts` | Question bank answers starters; AI drafts the rest; falls back to the bank when AI is off |
| FR-05 | Advisor builds a quote in NZD with supplier terms and exports an itinerary PDF | Must | Partial | `/advisor/quotes/new`, `POST /api/quotes` | Quote builder built; PDF export not built |
| FR-06 | AI text reaches a client only after an advisor approves it; approvals audited | Must | Built | `/advisor/approvals`, `PATCH /api/drafts/[id]`, `audit_log` | Edited text is what is sent; original kept |
| FR-07 | Deposit through a payment provider with receipt; failures and double charges handled; card data held by the provider | Must | Mocked | `src/lib/server/integrations/payments.ts`, `POST /api/trips/[id]/deposit` | Test provider; server sets the amount; idempotency key |
| FR-08 | Email and SMS reminders for passport, payments, documents and check-in; clients can opt out | Must | Partial | `src/lib/server/repo/reminders.ts`, hourly job | Email 3 days before due, once each; SMS and opt-out not built |
| FR-09 | Import bookings from a file; flight-status feed raises alerts with a drafted client message | Must | Partial | `src/lib/server/integrations/flight-status.ts`, `/advisor/alerts` | Mock feed, alerts and drafts built; file import not built |
| FR-10 | Advisors upload, clients download trip documents | Should | Not built | `documents` table only | |
| FR-11 | NZD and foreign currencies, time zones and the date line, NZ English, macrons, dd/mm/yyyy | Must | Partial | `src/lib/format.ts`, `src/lib/time.ts` | NZD, dates, macrons and time zones built; foreign-currency lines not built |
| FR-12 | Owner sees time to quote, enquiry-to-booking rate, reminders acted on | Should | Not built | | |
| FR-13 | Live booking-system links | Could | Not built (deferred) | | After launch |
| FR-14 | Client trip dashboard | Should · Proposed | Partial | `/trips` | Lists own trips with status |
| FR-15 | Change or cancel request creates an advisor task | Should · Proposed | Not built | | Messages exist |
| FR-16 | Payment schedule per quote | Must · Proposed | Not built | | |
| FR-17 | Help centre with FAQs and a contact route | Should · Proposed | Partial | Trip assistant, `/advisor/faqs` | Help answers built; separate help pages not built |
| FR-18 | Travel insurance option with commission disclosed | Should · Proposed | Not built | | |
| FR-19 | Group and multi-stop enquiry types | Could · Proposed | Not built | | |

## 3. AI requirements and guardrails

| ID | Requirement | Priority | Status | How it's met |
|---|---|---|---|---|
| AI-01 | AI output labelled as a draft until approved | Must | Built | "AI draft · prices not confirmed" on planner replies; bank answers labelled "From our advisors' answers"; drafts pending in the approval queue |
| AI-02 | No price, visa, entry or health rule as fact without a cited source, plus a check-with-your-advisor note | Must | Built | System prompts forbid it; only `https://` sources kept; bank answers link official sources (tested: no dollar amounts) |
| AI-03 | Never-state-as-fact list enforced in prompts and tests | Must | Partial | In prompts and question bank tests; the list itself awaits the lawyer-checked rule list |
| AI-04 | No passport numbers or card data in prompts, logs or analytics | Must | Built | Passport numbers never leave the database decrypted except to the trip owner; logs exclude request bodies |
| AI-05 | Refuse unsafe or out-of-scope requests and hand over to an advisor | Must | Built | Prompt rules; planner fallback offers bank questions and "Ask an ST advisor" |
| AI-06 | Resist prompt injection | Must | Partial | Rules in the system prompt; structured output schema; dedicated injection tests not written |
| AI-07 | Answers grounded in official and supplier sources; escalate where none exists | Must | Partial | Source links on rules answers; no retrieval from supplier data yet |
| AI-08 | ~30-question advisor-checked evaluation set on every prompt or model change | Must | Not built | `npm run test:chat` checks assistant phrasing only |
| AI-09 | Monitor AI quality, refusals and cost without personal data | Should | Partial | Daily usage table (`ai_usage`) and request cap |

## 4. Non-functional requirements

| ID | Area | Requirement | Priority | Status | Evidence |
|---|---|---|---|---|---|
| NFR-01 | Security | Least privilege, HTTPS, security headers, no critical scan findings | Must | Partial | Role checks on every endpoint (tested), CSP and headers, HSTS over HTTPS; OWASP ZAP scan not run |
| NFR-02 | Privacy | Minimum data, encrypt passport data, mask on screen, retention and deletion | Must | Built | Encryption, masking, export, deletion, 30-day purge |
| NFR-03 | Payments | Provider holds card data; webhook checks; refunds and double charges tested | Must | Partial | No card data stored; idempotent deposits; webhooks and refunds wait for a provider |
| NFR-04 | Accessibility | WCAG 2.1 AA: automated checks plus manual keyboard and screen-reader pass | Must | Partial | axe on key pages, keyboard tests; screen-reader pass needs a person |
| NFR-05 | Mobile | Mobile-first, tested on phones | Must | Partial | Responsive layouts and mobile menu; real-phone testing open |
| NFR-06 | Performance | Thresholds set after a baseline | Should | Partial | Baseline taken: LCP 1.4–3.0 s on a throttled phone ([report](../05-Testing/04-Performance-Test-Report.md)); k6 load test open |
| NFR-07 | Availability | Uptime and error alerts; manual fallback | Must | Not built | Needs hosting |
| NFR-08 | Data location | NZ or agreed region | Should | Not built | Hosting decision |
| NFR-09 | Recovery | Backup restored and rollback rehearsed before go-live | Must | Not built | Procedure in [Rollback and Recovery](../06-Deployment/02-Rollback-and-Recovery-Plan.md) |
| NFR-10 | Email delivery | SPF, DKIM, DMARC | Must | Not built | Email provider decision |
| NFR-11 | Maintainability | Rules file for AI tools, review on every change, a test for every fixed bug | Should | Built | `AGENTS.md`, CI, regression tests for each defect in the [defect log](../05-Testing/03-Defect-Log.md) |

## 5. Legal requirements

| ID | Requirement | Priority | Status |
|---|---|---|---|
| LR-01 | Every client-facing AI output approved by an advisor (Consumer Guarantees Act) | Must | Built |
| LR-02 | No misleading claims about prices, availability or protection (Fair Trading Act) | Must | Built in product; marketing copy needs a legal read |
| LR-03 | Privacy Act handling of passport and traveller data | Must | Built (export, deletion, minimum data); breach plan agreed in `docs/PRIVACY.md` |
| LR-04 | Entry, visa and health rules link official sources with an advisor note | Must | Built |
| LR-05 | TAANZ details shown only if confirmed | Should | Built (placeholder text until confirmed) |
| LR-06 | Launch pages live: terms, cancellation, complaints, privacy, not-a-substitute notice | Must | Partial: pages exist with placeholder text for the lawyer |
| LR-07 | Monthly rule-change tracker with a person approving changes | Should | Process in the [support plan](../07-Maintenance/02-Maintenance-and-Support-Plan.md) |
| LR-08 | Fees as separate lines before payment | Must · Proposed | Not built |

## 6. Website requirements (WS)

The website document lists navigation, page and role rules WS-01 to WS-75. Built today: sticky header, current-page marking, mobile menu, keyboard menu, footer with legal links, Get a quote on every public page, return-after-sign-in, friendly 404 and 403 pages, home, overseas, search, planner, enquiry, legal, sign-in and sign-up, my trips, trip detail with messages, and the advisor workbench pages. Not built: trip categories, breadcrumbs, about and contact pages, documents and payments sub-pages, admin pages. Each case is tracked in [docs/TEST-COVERAGE.md](../../docs/TEST-COVERAGE.md).

## 7. Data requirements

Core entities: users, sessions, enquiries and their travellers, trips, travellers, flight segments, quotes and options, payments, reminders, documents, drafts, alerts, messages, audit log, outbox, help answers, planner question bank and site content. See [Database Design](../03-Design/03-Database-Design.md).

Test data is synthetic only: made-up people, clearly fake passport numbers (TEST…), the payment provider's test mode and a mock flight-status feed.

## 8. External interfaces

| Interface | Purpose | Status |
|---|---|---|
| Claude API | Planner drafts, quote intros, client message drafts | Built; off by default (`AI_ENABLED`) |
| Payment provider | Deposits, receipts, refunds | Test adapter |
| Email provider | Quotes, approved messages, reminders | Outbox adapter (stored, viewable at `/advisor/outbox`) |
| Flight-status feed | Disruption alerts | Mock adapter |
| Photon, Open-Meteo, Wikipedia | Place search, descriptions and photos | Built, server-side with cache |
