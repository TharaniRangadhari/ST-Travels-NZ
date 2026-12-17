# Configuration Guide

| | |
|---|---|
| Version | 1.0 · 10/12/2026 |
| Template | `.env.example` (copy to `.env.local` for development; in production set these in the host's environment settings) |
| Checked by | `src/lib/server/env.ts` at start-up |

## 1. Settings

| Setting | Required in production | Default | Purpose |
|---|---|---|---|
| `DATABASE_PATH` | Yes (on a persistent disk) | `.data/trip-hub.db` | SQLite file |
| `SITE_URL` | Yes | `http://localhost:3000` | Public address: sitemap, email links, same-origin check; `https://` turns on HSTS and upgrade-insecure-requests |
| `DATA_ENCRYPTION_KEY` | **Yes**: the app refuses to start without it | development key | 64 hex characters; encrypts passport numbers. Back it up separately |
| `SEED_DEMO_DATA` | Must be unset or `0` | on in development, off in production | Demo trips and accounts in an empty database |
| `TRUST_PROXY` | `1` only behind a proxy you control | `0` | Believe `X-Forwarded-For` for rate limits |
| `CRON_SECRET` | Yes | — | Bearer secret for `POST /api/cron/maintenance` (24+ characters) |
| `AI_ENABLED` | Optional | `0` | `1` = use Claude; `0` = question bank and sample drafts |
| `AI_MODEL` | Optional | `claude-opus-5-5` | Claude model |
| `AI_DAILY_REQUEST_LIMIT` | Optional | `500` | Cost guard |
| `ANTHROPIC_API_KEY` | When AI is on | — | Claude API key (locally `ant auth login` works instead) |
| `PAYMENT_PROVIDER` | Yes at launch | `test` | Only the test adapter exists so far |
| `EMAIL_PROVIDER` | Yes at launch | `outbox` | Only the outbox adapter exists so far |
| `EMAIL_FROM` | Yes | `TS Trip Hub <no-reply@sttravels.example>` | Sender |
| `FLIGHT_STATUS_PROVIDER` | Yes at launch | `mock` | Only the mock feed exists so far |
| `APP_VERSION` | Recommended | `dev` | Release name shown by `/api/health` and the start-up log (the Docker build sets it) |
| `REQUIRE_LAUNCH_READY` | Live site | `0` | `1` makes the server refuse to start (exit code 1) while any start-up launch warning applies. Leave at `0` on staging, which uses test providers |
| `WARM_PLACES` | Optional | `1` | In production, fetch the featured places' details in the background at start-up, so the first visitors don't wait |
| `LOG_LEVEL` | Optional | `info` in production, `debug` in development | `debug`, `info`, `warn` or `error` |

At start-up the server logs a warning for each risky production value: no `CRON_SECRET`, demo data on, `SITE_URL` not https, or a test/outbox/mock adapter.

Generate a key:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

## 2. Settings used only by tests and tools

| Setting | Used by | Purpose |
|---|---|---|
| `NEXT_DIST_DIR` | Playwright, speed check | Separate build folder (`.next-e2e`, `.next-build`) so test servers don't clash with `npm run dev` |
| `E2E_PORT` | Playwright | Test server port (default 3100) |
| `NEXT_OUTPUT` | Docker build | `standalone` builds a self-contained server for the image |
| `SMOKE_BASE_URL` | Smoke suite | Site to check; when set no local server is started |
| `SMOKE_CLIENT_EMAIL` / `_PASSWORD`, `SMOKE_ADVISOR_EMAIL` / `_PASSWORD` | Smoke suite | Accounts for the sign-in checks on a real site (skipped without them) |
| `SMOKE_USE_DEMO_ACCOUNTS` | Smoke suite | `1` = use the demo accounts (demo or staging builds only) |
| `CI` | Playwright | Production build, retries, GitHub reporter |

## 3. Environments

| Environment | Database | AI | Payments / email / flights | Demo data |
|---|---|---|---|---|
| Development | `.data/trip-hub.db` | off (optional on) | test / outbox / mock | yes |
| Automated tests | `.data/e2e.db`, reset each run; unit tests use a temporary file per test file | off | test / outbox / mock | yes |
| Staging (planned) | persistent disk | on with a low cap | provider test modes | synthetic only |
| Production | persistent disk, NZ or agreed region | on | live providers | **no** |
