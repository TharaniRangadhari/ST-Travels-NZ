# Security Design and Threat Model

| | |
|---|---|
| Version | 1.0 · 10/12/2026 |
| Requirements | NFR-01, NFR-02, NFR-03, AI-04, AI-06, LR-03 |

## 1. Assets

| Asset | Sensitivity |
|---|---|
| Passport numbers | Highest: identity fraud risk |
| Traveller names, dates of birth, passport expiry, trip details | Personal information (Privacy Act 2020) |
| Account credentials and sessions | Account takeover |
| Quotes, payments, approvals | Financial and legal record |
| AI prompts and drafts | Could carry personal data or wrong advice |
| `DATA_ENCRYPTION_KEY`, `CRON_SECRET`, `ANTHROPIC_API_KEY` | Secrets |

## 2. Trust boundaries

Browser ↔ app (HTTPS) · app ↔ database file · app ↔ Claude, payment, email, flight-status and place-search services · host scheduler ↔ maintenance endpoint. **The browser is never trusted**: roles, owners and amounts are checked on the server on every call.

## 3. Threats (STRIDE) and controls

| Threat | Example | Controls | Verified by |
|---|---|---|---|
| **S**poofing | Password guessing; forged session | scrypt hashes; same message for wrong password and unknown email; sign-in rate limit; random 256-bit session tokens stored hashed; HTTP-only, SameSite=Lax, `__Host-` cookie in production | `accounts`, `api` and `zz-rate-limits` e2e specs |
| | Spoofed client address to dodge rate limits | `X-Forwarded-For` trusted only when `TRUST_PROXY=1` behind a proxy we control | `security.test.ts` (defect D-01) |
| **T**ampering | Changed deposit amount; edited form fields | Amount computed from the saved quote; zod validation on every input; idempotency key per payment | `api.spec.ts` deposit tests |
| | Cross-site request forgery | Same-origin `Origin` check on every write; SameSite cookies | "every write refuses a request from another site" |
| **R**epudiation | "I didn't approve that" | Audit log: approvals, quotes, payments, edits, account changes, with actor and time; original AI text kept | `repo.test.ts`, journeys |
| **I**nformation disclosure | Client reads another client's trip | Owner check; 404 for others' trips so ids can't be probed | `api.spec.ts`, `client-trips.spec.ts` |
| | Passport numbers leaked from a backup or log | AES-256-GCM at rest; masked on screen; never in prompts, emails or logs; purge 30 days after the trip; logs omit request bodies | `repo.test.ts` (TC-040), reminder test |
| | Content injection / XSS | React escaping; strict Content Security Policy; no `dangerouslySetInnerHTML` for user text | `accounts.spec.ts` (TC-017) |
| | Clickjacking | `frame-ancestors 'none'`, `X-Frame-Options: DENY` | headers in `next.config.ts` |
| **D**enial of service | Flooding chat, planner, enquiries | Per-address rate limits; request size limit; AI daily cap | `zz-rate-limits.spec.ts` |
| **E**levation of privilege | Client calls advisor endpoints | `requireApiAdvisor()` on every advisor route; proxy plus page-level checks | "protected endpoints refuse visitors and clients" |
| AI-specific | Prompt injection; AI states a rule as fact | Rules in the system prompt; structured output; only https sources kept; drafts need approval; question bank answers checked by advisors | `plan-questions.test.ts`; injection tests open (AI-06) |

## 4. Security headers (`src/lib/security-headers.ts`)

`next.config.ts` sends these on every response; their values are fixed when the image is built. HSTS and `upgrade-insecure-requests` depend on `SITE_URL`, which is only known when the server starts, so `src/proxy.ts` adds them at request time (D-21). A header set by the proxy replaces the one from the config, so over https the proxy re-sends the whole policy with the extra directive (D-22).

| Header | Value |
|---|---|
| Content-Security-Policy | `default-src 'self'`; images only from this site, Unsplash and Wikimedia; `frame-ancestors 'none'`; `form-action 'self'`; `object-src 'none'`; `upgrade-insecure-requests` over HTTPS |
| Strict-Transport-Security | `max-age=63072000; includeSubDomains; preload`, sent when `SITE_URL` is https at start-up (proxy) |
| X-Content-Type-Options | nosniff |
| Referrer-Policy | strict-origin-when-cross-origin |
| X-Frame-Options | DENY |
| Permissions-Policy | camera, microphone, geolocation off; payment self |

## 5. Secrets

- Set in the host's environment settings, never committed (`.env*` ignored; `.env.example` lists names only).
- Production refuses to start without `DATA_ENCRYPTION_KEY`. Back it up separately: without it, encrypted passport numbers can't be read.
- `CRON_SECRET` compared in constant time.

## 6. Open items before launch

- OWASP ZAP scan and dependency audit (NFR-01).
- Dedicated prompt-injection tests (AI-06).
- Payment webhook signature checks once a provider is chosen (NFR-03).
- Uptime and error alerting (NFR-07).
