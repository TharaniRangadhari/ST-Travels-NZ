# Setup and deployment

## Settings

Every setting is listed with an explanation in `.env.example`. Locally none are needed. In production you must set at least:

| Setting | Why |
|---|---|
| `DATA_ENCRYPTION_KEY` | Encrypts passport numbers. The server refuses to start in production without it. Keep a copy in a password manager: without it, stored passport numbers can't be read. |
| `SITE_URL` | Your public `https://` address. Used for the sitemap, links in emails and the cross-site request check. |
| `DATABASE_PATH` | A file on a persistent disk. |
| `CRON_SECRET` | Protects the scheduled maintenance job. |
| `TRUST_PROXY=1` | Only if the app runs behind a proxy that sets `X-Forwarded-For` (otherwise rate limits see one IP for everyone). |

Demo data is **not** loaded in production unless `SEED_DEMO_DATA=1`. Create the first advisor account by signing up and then running, on the server:

```
npm run db:make-advisor -- name@sttravels.co.nz
```

## Database

SQLite through Node's built-in `node:sqlite` (no native build). The schema is created and migrated on start-up (`src/lib/server/db/migrations.ts`); add new migrations to the end of the list, never edit an old one.

- **Backups:** `npm run db:backup` (or `node scripts/ops/backup-db.mjs <target>`) writes a consistent copy while the site runs and checks its integrity. Run it at least daily and keep copies off the server.
- **Hosting:** needs a host with a persistent disk and one app instance (a VPS, Fly.io, Railway, Render with a disk). Serverless hosts without a disk, or several instances, need a move to Postgres. The data layer keeps all SQL in `src/lib/server/repo/*` to make that move contained.

## Scheduled job

Call this hourly (cron, the host's scheduler, or GitHub Actions):

```
curl -X POST -H "Authorization: Bearer $CRON_SECRET" https://YOUR-SITE/api/cron/maintenance
```

It checks flight status and raises alerts, emails clients about reminders due within 3 days (each once), removes expired sessions, and deletes passport numbers 30 days after a trip ends.

## Rate limits

Limits are kept in memory (`src/lib/server/rate-limit.ts`), which is right for one server. With several instances, move the store to Redis or use the host's rate limiting.

## AI

Set `AI_ENABLED=1` and `ANTHROPIC_API_KEY`. `AI_DAILY_REQUEST_LIMIT` caps cost; when it is reached, or the API fails, users get the built-in sample replies and nothing breaks. The AI never sees passport numbers, card details or contact details.

## Place search

Uses the public Photon (OpenStreetMap) and Wikipedia services, which are free for light use. Before launch, check their usage policies; for real traffic, host our own Photon instance and change the URL in `src/lib/geo.ts`.

## Checks before each release

```
npm run typecheck
npm test
npm run test:e2e
npm run build
```

After deploying, check the live site with `SMOKE_BASE_URL=https://YOUR-SITE npm run test:smoke` (read-only; creates no data).

`.github/workflows/ci.yml` runs the same checks on GitHub once the repository is pushed.
