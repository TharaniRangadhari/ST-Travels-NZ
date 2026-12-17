# Detailed Design (Low-Level Design)

| | |
|---|---|
| Version | 1.0 · 10/12/2026 |
| Related | [System Architecture](01-System-Architecture.md) |

## 1. Modules

| Module | Files | Responsibility |
|---|---|---|
| Database | `src/lib/server/db/index.ts`, `migrations.ts`, `seed.ts`, `transaction.ts` | One connection per process (WAL, foreign keys on); applies migrations in order; first start loads content from `data/*.json` and, in development, demo data; empty content tables are filled on later starts; nested transactions use savepoints |
| HTTP helpers | `src/lib/server/http.ts` | `route()` wrapper (same-origin check, JSON errors), `readJson()` (JSON only, size limit, zod validation, 422 with field errors), `requireApiUser/Advisor()`, `rateLimit()`, `clientIp()` |
| Auth | `src/lib/server/auth/*`, `src/proxy.ts` | scrypt password hashes; random session tokens stored hashed; 14-day sessions renewed on use; proxy redirects signed-out visitors from private pages |
| Crypto | `src/lib/server/crypto.ts` | AES-256-GCM `encrypt`/`decrypt` for passport numbers; production refuses to start without a key |
| Repositories | `src/lib/server/repo/*.ts` | `users`, `enquiries`, `trips`, `workbench` (drafts, alerts, quotes), `faqs`, `plan-questions`, `catalog`, `reminders`, `audit` |
| AI | `src/lib/server/ai/claude.ts`, `planner.ts`, `drafter.ts` | Claude client with daily cap and usage log; structured output against zod schemas; `AiUnavailable` when off or failing |
| Knowledge base | `src/lib/kb.ts` | Trip assistant: tokeniser (synonyms, stems, macron folding), in-memory FAQ index rebuilt when an advisor edits, flight and place answers |
| Place search | `src/lib/geo.ts`, `src/app/api/places`, `src/app/search/page.tsx` | Known places from our own tables first (`findCatalogPlace`), then Photon with Open-Meteo fallback; Wikipedia summary capped at 1.5 s; nearby sights streamed in; cache with shared in-flight requests; start-up warm-up; nearest known airport |
| Adapters | `src/lib/server/integrations/payments.ts`, `email.ts`, `flight-status.ts` | Test charge, outbox email, mock flight changes |
| Logging | `src/lib/server/log.ts` | `logger(scope)`: JSON lines in production, plain text in development; `LOG_LEVEL`; never personal data |
| Start-up and health | `src/instrumentation.ts`, `src/app/api/health/route.ts` | Opens and migrates the database and logs risky production settings before the first request; logs render errors; health reports database and schema status |
| Formatting | `src/lib/format.ts`, `src/lib/time.ts` | NZD from cents, dd/mm/yyyy, NZ time zone, "time ago" |

## 2. Trip planner (FR-04, AI-01 to AI-05)

```mermaid
sequenceDiagram
  actor T as Traveller
  participant P as /plan (PlanChat)
  participant API as POST /api/plan
  participant PL as planner.ts
  participant QB as plan-questions repo
  participant C as Claude API
  T->>P: picks a starter or types a message
  P->>API: { messages[], questionId? }
  API->>API: same origin, rate limit (10/min), zod
  API->>PL: planReply(messages, questionId)
  alt picked from the bank, or typed word for word
    PL->>QB: getPlanQuestion(id, activeOnly)
    QB-->>PL: stored answer
    PL-->>API: mode "bank"
  else
    PL->>C: system rules + conversation (structured output)
    alt AI answered
      C-->>PL: text, days, estimate, sources
      PL-->>API: mode "ai" (only https sources kept)
    else AI off or unavailable
      PL->>QB: matchPlanQuestion(latest)
      alt close match
        PL-->>API: mode "bank"
      else
        PL-->>API: mode "sample" + suggestions
      end
    end
  end
  API-->>P: reply
  P-->>T: labelled reply + "Ask an ST advisor"
```

**Matching rule.** Words are tokenised the same way as the trip assistant. A question matches when at least 60% of its own words are in the message, or two of its keywords are, or one keyword plus 30% of its words. The highest score wins (question-word overlap + 0.25 per keyword), so "visa for Japan" picks the general visa question, not the USA one.

## 3. Enquiry to quote to deposit (FR-02, FR-05, FR-06, FR-07)

```mermaid
sequenceDiagram
  actor C as Client
  actor A as Advisor
  participant W as Website
  participant API as API
  participant DB as Database
  participant M as Email (outbox)
  C->>W: fills /enquiry
  W->>API: POST /api/enquiries
  API->>API: validate dates, travellers, passport expiry, rate limit 5/10 min
  API->>DB: insert enquiry (+ travellers), owner = signed-in client
  API-->>C: ENQ-reference
  A->>W: /advisor/enquiries → Build quote
  W->>API: POST /api/ai/quote-intro (optional draft)
  A->>W: Approve and send quote
  W->>API: POST /api/quotes
  API->>DB: trip, quote, options (cents); audit "sent quote"
  API->>M: quote email
  C->>W: /trips/TRP-… choose option, accept terms
  W->>API: POST /api/trips/{id}/deposit { optionId, acceptTerms, idempotencyKey }
  API->>DB: amount from the saved quote (never the browser)
  API->>API: charge (test provider)
  API->>DB: payment row (unique idempotency key)
  API-->>C: receipt or decline reason
```

## 4. Draft approval and disruption (FR-06, FR-09, LR-01)

```mermaid
sequenceDiagram
  participant S as Hourly job
  participant F as Flight status (mock)
  participant DB as Database
  actor A as Advisor
  participant AI as Drafter
  participant M as Email
  S->>F: check segments
  F-->>S: change found
  S->>DB: one alert per change
  A->>AI: Draft message (POST /api/alerts/{id}/draft)
  AI->>DB: draft (pending), original kept
  A->>DB: edit + approve (PATCH /api/drafts/{id})
  DB->>DB: status approved, decided_by, audit entry
  DB->>M: approved text to the client
  A->>DB: Mark handled
```

A draft can be decided once; a rejected draft is never sent.

## 5. Reminders (FR-08)

The hourly job calls `sendDueReminders(now)`: reminders not done, not yet emailed, due within `REMINDER_LEAD_DAYS = 3` (NZ date). Each email is sent, then `emailed_at` is set, so each reminder goes once. Emails never contain passport numbers.

## 6. Error handling

| Case | Response |
|---|---|
| Invalid input | 422 `{ error, fields: { "travellers.0.dob": "…" } }`; the form shows each message against its field |
| Not JSON / too large / bad JSON | 415 / 413 / 400 |
| Not signed in / wrong role | 401 / 403 |
| Unknown id or someone else's trip | 404 (doesn't reveal that it exists) |
| Too many requests | 429 with `Retry-After` |
| Unexpected error | 500 with a generic message; logged without the request body |
| AI unavailable | Planner falls back to the question bank; drafts use built-in samples |

## 7. Conventions

- Money: integer cents, formatted as NZD only for display.
- Dates: stored ISO (UTC); trip dates `yyyy-mm-dd`; shown dd/mm/yyyy in NZ time.
- IDs: readable prefixes from the `counters` table (`ENQ-1001`, `TRP-1043`); planner questions `pq-…`.
- JSON columns (keywords, links, days, sources) are parsed in the repository, never in pages.
