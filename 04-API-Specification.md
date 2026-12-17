# API Specification

| | |
|---|---|
| Version | 1.0 · 10/12/2026 |
| Base URL | The site itself (`SITE_URL`); all endpoints under `/api` |
| Format | JSON in and out (`Content-Type: application/json`); request bodies up to the server's size limit |
| Schemas | zod schemas in `src/lib/validation.ts` (shared with the forms) |

## 1. Common rules

| Rule | Detail |
|---|---|
| Authentication | Session cookie (`tth_session`, or `__Host-tth_session` in production): HTTP-only, SameSite=Lax, 14 days, renewed on use |
| Roles | **Public** · **Signed in** (client or advisor) · **Advisor** |
| Cross-site protection | Every write (POST, PUT, PATCH, DELETE) must carry an `Origin` header for this site, otherwise **403**. Exception: the maintenance job, which uses its own secret |
| Errors | `{ "error": "message", "fields"?: { "path.to.field": "message" } }` |
| Caching | Personal and changing responses send `Cache-Control: no-store` |
| Rate limits (per client address) | chat 30/min · places 60/min · plan 10/min (also AI drafting) · enquiry 5/10 min · login 8/15 min · signup 5/hour · write 60/min; over the limit → **429** with `Retry-After` |

### Status codes

| Code | Meaning |
|---|---|
| 200 / 201 | OK / created |
| 400 | Body isn't valid JSON |
| 401 | Not signed in (or wrong maintenance secret) |
| 403 | Wrong role, or a cross-site write |
| 404 | Not found, or someone else's trip (ids can't be probed) |
| 413 / 415 | Body too large / not JSON |
| 422 | Validation failed; see `fields` |
| 429 | Too many requests |
| 500 | Unexpected error: generic message with a short `reference` that matches the server log line (never request bodies) |
| 503 | `/api/health` only: the database can't be used or migrations are missing |

## 2. Endpoints

### Accounts

| Method and path | Access | Request | Response |
|---|---|---|---|
| `POST /api/auth/signup` | Public | `{ name, email, password }` | 201 `{ user }`, signs in; creates a **client** account |
| `POST /api/auth/login` | Public | `{ email, password }` | 200, sets the cookie · 401 same message for wrong password and unknown email |
| `POST /api/auth/logout` | Public | — | 200, ends this session |
| `GET /api/auth/me` | Public | — | `{ user }` or `{ user: null }` |
| `PATCH /api/account` | Signed in | `{ name }` | updated user |
| `DELETE /api/account` | Signed in | — | deletes the account and its data (Privacy Act) |
| `GET /api/account/export` | Signed in | — | JSON download of everything held about the user (`account`, trips, messages) |

### Enquiries

| Method and path | Access | Request | Response |
|---|---|---|---|
| `POST /api/enquiries` | Public | `enquirySchema`: `destination, depart, ret, budget, notes, contact { name, email, phone }, travellers[] { givenNames, surname, dob?, passportExpiry?, matchesPassport }, source` | 201 `{ id: "ENQ-…" }` · 422 for past dates, return before departure, expired passport, future date of birth, 0 or more than 12 travellers |
| `GET /api/enquiries?status=new\|quoting\|quoted\|closed\|open` | Advisor | — | inbox list |
| `GET /api/enquiries/{id}` | Advisor | — | one enquiry with travellers |
| `PATCH /api/enquiries/{id}` | Advisor | `{ status?, assignToMe? }` | updated enquiry |

### Quotes, drafts and AI

| Method and path | Access | Request | Response |
|---|---|---|---|
| `POST /api/quotes` | Advisor | `quoteSchema`: enquiry id, title, adults, children, deposit %, options[] { label, airline, perAdult, perChild, source, terms }, intro | 201 `{ tripId }`; emails the client; audited. 422 for zero prices or no options |
| `POST /api/ai/quote-intro` | Advisor | quote details | draft intro text for the advisor to edit |
| `PATCH /api/drafts/{id}` | Advisor | `{ decision: "approved" \| "rejected", body }` | the approved text is sent (client messages with a trip); a draft can be decided once |

### Trips, payments and messages

| Method and path | Access | Request | Response |
|---|---|---|---|
| `GET /api/trips` | Signed in | — | `{ trips }`: the signed-in user's own trips |
| `GET /api/trips/{id}` | Signed in | — | one trip · 404 if not yours |
| `POST /api/trips/{id}/deposit` | Signed in (owner) | `{ optionId, acceptTerms: true, idempotencyKey, testOutcome? }` | receipt or decline · amount always computed on the server from the saved quote · the same key returns the first result |
| `GET /api/trips/{id}/messages` | Signed in (owner or advisor) | — | messages |
| `POST /api/trips/{id}/messages` | Signed in (owner or advisor) | `{ body }` | the new message |

### Disruption watch

| Method and path | Access | Request | Response |
|---|---|---|---|
| `POST /api/alerts/check` | Advisor | — | runs the flight-status check now |
| `POST /api/alerts/{id}/draft` | Advisor | — | drafts a client message (AI or template), waits in Approvals |
| `POST /api/alerts/{id}/resolve` | Advisor | — | marks the alert handled |

### Help answers, planner and question bank

| Method and path | Access | Request | Response |
|---|---|---|---|
| `POST /api/chat` | Public | `{ message }` | `{ answer: { text, links, source, draft }, related, ms }` |
| `GET /api/faqs` | Public | `?id=` one · `?q=` search · none = all grouped by topic | help answers |
| `PUT /api/faqs/{id}` | Advisor | `{ question, answer, keywords[], links[], markReviewed }` | updated answer, live on the next question |
| `GET /api/plan` | Public | — | `{ starters: [{ id, label, question }] }` |
| `POST /api/plan` | Public | `{ messages: [{ role, content }] (1–20, last from the traveller), questionId?: "pq-…" }` | `{ text, days[], estimate, sources[], mode: "bank" \| "ai" \| "sample", questionId?, suggestions? }` |
| `GET /api/plan/questions` | Advisor | — | the whole question bank, inactive entries included |
| `POST /api/plan/questions` | Advisor | `planQuestionSchema`: `label, question, keywords[], text, days[] { day, plan }, estimate, sources[] { label, url (https only) }, featured, active, markReviewed` | 201 the new question |
| `PUT /api/plan/questions/{id}` | Advisor | same as above | updated question · 404 unknown id |

### Search, health and maintenance

| Method and path | Access | Request | Response |
|---|---|---|---|
| `GET /api/places?q=&mode=place\|flight&scope=world\|nz` | Public | — | matching places (proxied OpenStreetMap search, cached on the server) |
| `GET /api/health` | Public | — | 200 `{ status: "ok", version, time, checks: { database, schema: "3/3" }, ms }` or 503 with `status: "error"`; no settings or personal data |
| `POST /api/cron/maintenance` | `Authorization: Bearer <CRON_SECRET>` | — | `{ alertsRaised, remindersEmailed, sessionsRemoved, passportNumbersRemoved }` |

## 3. Verification

Every protected endpoint is called by `tests/e2e/api.spec.ts` ("every endpoint") as a visitor (expects 401), as a client on advisor endpoints (403) and from another site (403).
