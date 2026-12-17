# Database Design

| | |
|---|---|
| Version | 1.0 · 10/12/2026 |
| Engine | SQLite (Node 24 `node:sqlite`), WAL mode, foreign keys on, 5 s busy timeout |
| File | `DATABASE_PATH`, default `.data/trip-hub.db` |
| Schema source | `src/lib/server/db/migrations.ts` (numbered, applied in order, recorded in `schema_migrations`) |

## 1. Migrations

| # | Name | Adds |
|---|---|---|
| 1 | initial schema | Accounts, enquiries, trips, travellers, segments, quotes, payments, reminders, documents, drafts, alerts, messages, audit log, outbox, help answers, AI usage |
| 2 | reminder emails | `reminders.emailed_at` and an index for pending reminders |
| 3 | site content and planner question bank | `airports`, `destinations`, `nz_places`, `featured_destinations`, `featured_routes`, `plan_questions` |
| 4 | coordinates for places in Aotearoa | `nz_places.kind`, `lat`, `lon` (so place links need no lookup) |

**Seeding.** On first start (no help answers yet) the content tables are filled from `data/faqs.json`, `data/catalog.json` and `data/plan-questions.json`, and demo data is added when `SEED_DEMO_DATA=1` (default in development only). On later starts any content table that is still empty is filled, so an existing database picks up tables from new migrations. Tables an advisor has edited are never overwritten.

## 2. Entity relationships

```mermaid
erDiagram
  users ||--o{ sessions : has
  users ||--o{ enquiries : "submits (optional)"
  users ||--o{ trips : owns
  users ||--o{ messages : writes
  enquiries ||--o{ enquiry_travellers : lists
  enquiries ||--o| trips : "becomes"
  trips ||--o{ travellers : has
  trips ||--o{ segments : flies
  trips ||--o| quotes : "is quoted by"
  quotes ||--o{ quote_options : offers
  trips ||--o{ payments : receives
  quote_options ||--o{ payments : "paid for"
  trips ||--o{ reminders : has
  trips ||--o{ documents : has
  trips ||--o{ alerts : raises
  trips ||--o{ drafts : "messages about"
  alerts |o--o| drafts : "drafted as"
  trips ||--o{ messages : has
  faq_categories ||--o{ faqs : groups
  airports ||--o{ destinations : "nearest to"
  airports ||--o{ nz_places : "nearest to"
  airports ||--o{ featured_routes : "from / to"
  users |o--o{ plan_questions : reviews
  users |o--o{ faqs : reviews
```

## 3. Data dictionary

### Accounts

| Table | Column | Type | Rules |
|---|---|---|---|
| users | id | TEXT PK | `u-…` |
| | email | TEXT | unique, case-insensitive |
| | name, created_at | TEXT | |
| | role | TEXT | `client` or `advisor` |
| | password_hash | TEXT | `scrypt$N$r$p$salt$hash` |
| sessions | token_hash | TEXT PK | SHA-256 of the random token; the token itself is only in the cookie |
| | user_id | TEXT FK users | cascade delete |
| | expires_at, created_at | TEXT | 14 days, renewed on use |
| counters | prefix, value | TEXT PK, INTEGER | readable ids (ENQ, TRP, …) |

### Enquiries and trips

| Table | Key columns | Rules |
|---|---|---|
| enquiries | id, user_id (nullable), contact_name/email/phone, destination, depart_date, return_date, budget_cents, notes, source, status, assigned_to, created_at | status `new`/`quoting`/`quoted`/`closed`; indexed by status and email |
| enquiry_travellers | enquiry_id, given_names, surname, dob, passport_expiry | no passport numbers |
| trips | id, user_id, enquiry_id, advisor_id, title, destination, status, disruption, depart_date, return_date, adults, children | indexed by owner and date |
| travellers | trip_id, given_names, surname, **passport_number_enc**, passport_last4, passport_expiry, nationality | number AES-256-GCM encrypted (`v1.iv.tag.data`); cleared 30 days after the trip |
| segments | trip_id, flight, from/to code, city, time zone, depart_utc, arrive_utc, status | times in UTC with each place's zone |

### Quotes and payments

| Table | Key columns | Rules |
|---|---|---|
| quotes | trip_id (unique), deposit_percent, held_until, intro, approved_by, approved_at | one quote per trip |
| quote_options | quote_id, position, label, airline, per_adult_cents, per_child_cents, terms, source | money in cents |
| payments | trip_id, option_id, amount_cents, status, provider, provider_ref, **idempotency_key (unique)** | `succeeded` or `declined`; no card data |

### Workbench

| Table | Key columns | Rules |
|---|---|---|
| drafts | kind, trip_id, client_name, reason, body, original_body, sources, status, decided_by, decided_at | `pending` → `approved`/`rejected` once; original AI text kept |
| alerts | trip_id, flight, change, severity, detected_at, draft_id, resolved | severity high/medium/low |
| messages | trip_id, user_id, body, created_at | client ↔ advisor |
| reminders | trip_id, type, due, done, emailed_at | emailed once, 3 days ahead |
| documents | trip_id, name, ready | placeholder for FR-10 |
| audit_log | at, actor_id, actor_label, action, entity, entity_id | every approval, quote, payment, edit and account change |
| outbox | to_email, subject, body, status, created_at, sent_at | stands in for the email provider |
| ai_usage | day, requests, input_tokens, output_tokens | daily cap and cost watch |

### Content

| Table | Key columns | Rules |
|---|---|---|
| faq_categories / faqs | id, category, question, answer, keywords (JSON), links (JSON), reviewed_by, reviewed_at, updated_at | the trip assistant's help answers |
| plan_questions | id (`pq-…`), label, question, keywords (JSON), reply_text, days (JSON), estimate, sources (JSON), featured, active, position, reviewed_by, reviewed_at, updated_at | the planner's question bank; `featured` = starter button; `active` = in use |
| airports | code (3 letters), city, country, hours_from_akl, region, lat, lon | flying times are typical, not schedules |
| destinations | name, country, kind, region, airport → airports, blurb, photo, best_time, position | overseas places |
| nz_places | name, region, island, blurb, image, image_alt, credit_author, credit_license, credit_file, airport → airports, tags (JSON), kind, lat, lon, position | photo credits required by the licences; coordinates let links skip the place lookup |
| featured_destinations | key, name, blurb, place, photo, search, position | "Popular overseas destinations" |
| featured_routes | from_code, to_code → airports, position | "Popular routes around the motu" |

## 4. Data protection and retention

| Data | Protection | Retention |
|---|---|---|
| Passport numbers | Encrypted; only the last characters shown; never in prompts, logs or emails | Deleted 30 days after the trip ends (hourly job) |
| Passwords | scrypt hashes | Until the account is deleted |
| Sessions | Hashed tokens | Expired ones removed hourly |
| Card data | Never stored (provider only) | — |
| Accounts and trips | Export and delete on request | Until deleted |

## 5. Backup

WAL mode allows a consistent online copy with SQLite's backup (`.backup`) or a file-system snapshot. Daily backups are kept off the server; see [Rollback and Recovery](../06-Deployment/02-Rollback-and-Recovery-Plan.md).
