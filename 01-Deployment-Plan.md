# Deployment Plan

| | |
|---|---|
| Version | 1.0 · 10/12/2026 · Draft (hosting not yet chosen) |
| Related | [docs/SETUP.md](../../docs/SETUP.md), [docs/LAUNCH-CHECKLIST.md](../../docs/LAUNCH-CHECKLIST.md), [Rollback and Recovery](02-Rollback-and-Recovery-Plan.md), [Configuration Guide](../04-Implementation/03-Configuration-Guide.md) |

## 1. Target environment

| Item | Requirement |
|---|---|
| Runtime | Node.js 24, one long-running process (`next start`) |
| Disk | Persistent disk for `DATABASE_PATH` (SQLite plus its `-wal` and `-shm` files) |
| Region | New Zealand or an agreed region for client data (NFR-08), confirmed on the vendor's own pages |
| HTTPS | TLS certificate; `SITE_URL` set to the `https://` address when the server starts (turns on HSTS and the `__Host-` session cookie checks; no rebuild needed) |
| Launch guard | On the live site set `REQUIRE_LAUNCH_READY=1`: the server exits with code 1 if any launch warning applies (test payments, outbox email, mock flight status, demo data, no https, no cron secret), so the old release keeps running |
| Proxy | If behind a load balancer or CDN you control, set `TRUST_PROXY=1` |
| Scheduler | Hourly `POST /api/cron/maintenance` with `Authorization: Bearer <CRON_SECRET>` |
| Backups | Daily, off the server, plus the encryption key stored separately |

Options that fit: a small VM (e.g. Azure NZ North, AWS) or a platform with persistent volumes. Serverless hosts without a persistent disk don't fit SQLite.

## 2. Environments and promotion

```mermaid
flowchart LR
  D[Developer machine] -->|pull request| CI[GitHub Actions: type check, unit, e2e, automation, production build]
  CI -->|merge to main| ST[Staging: synthetic data, provider test modes]
  ST -->|UAT signed| PR[Production]
```

## 3. Release steps

1. **Freeze:** all CI jobs green on `main`; release notes updated ([Release Notes](../04-Implementation/04-Release-Notes.md)).
2. **Backup:** `npm run db:backup` (or `node scripts/ops/backup-db.mjs`) and note the current release (git commit).
3. **Build:** `docker build --build-arg APP_VERSION=$(git rev-parse --short HEAD) -t trip-hub .` (or `npm ci && npm run build` on a Node 24 host).
4. **Deploy:** replace the running container (`docker compose -f deploy/compose.yaml up -d`) or restart `npm start`. At start-up the server checks its settings, migrates the database, fills new content tables and logs a `Ready` line with the version; read the warnings it logs. Wait until `GET /api/health` returns 200.
5. **Smoke test** (about 30 seconds): `SMOKE_BASE_URL=https://YOUR-SITE npm run test:smoke` with the smoke accounts set (see the [Configuration Guide](../04-Implementation/03-Configuration-Guide.md)). It is read-only. Then call `POST /api/cron/maintenance` once with the secret and check it returns counts. Any failure: stop and decide with the owner whether to roll back. Latest run: [Smoke Test Execution Report](../05-Testing/07-Smoke-Test-Execution-Report.md).
6. **Watch:** error logs and alerts for 30 minutes; if a Critical or High problem appears, follow the [rollback plan](02-Rollback-and-Recovery-Plan.md).
7. **Announce:** tell advisors what changed.

## 4. First go-live (once only)

From the launch checklist:

- [ ] Providers chosen and adapters added (payments, email, flight status); `PAYMENT_PROVIDER`, `EMAIL_PROVIDER`, `FLIGHT_STATUS_PROVIDER` set.
- [ ] `DATA_ENCRYPTION_KEY` generated and stored in two safe places.
- [ ] `SEED_DEMO_DATA` unset; first advisor account created (see `docs/SETUP.md`).
- [ ] SPF, DKIM and DMARC set for the sending domain (NFR-10).
- [ ] Hourly job scheduled; daily backups scheduled; restore rehearsed and timed (NFR-09).
- [ ] Uptime and error alerts to a chat channel (NFR-07).
- [ ] Lawyer-approved launch pages in place (LR-06); TAANZ text only if confirmed (LR-05).
- [ ] Assistant answers and planner questions reviewed by advisors.
- [ ] UAT signed; a real deposit taken and refunded end to end.
- [ ] Owner signs the go-live checklist.

## 5. Go/no-go

Go only if every item in section 4 is ticked and the [go-live acceptance criteria](../01-Planning/01-Project-Charter.md#8-success-criteria-go-live) are met.
