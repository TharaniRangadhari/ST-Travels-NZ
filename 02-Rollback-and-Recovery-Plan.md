# Rollback and Recovery Plan

| | |
|---|---|
| Version | 1.0 · 10/12/2026 |
| Requirement | NFR-09: backups restored once and timed, rollback rehearsed once, before go-live |

## 1. Targets (to confirm with the owner)

| Measure | Proposed target |
|---|---|
| Recovery point (data you could lose) | 24 hours (daily backup); tighter if needed with hourly copies |
| Recovery time (time to be back up) | 1 hour |

## 2. Backups

| What | How | When | Kept |
|---|---|---|---|
| Database | `npm run db:backup -- /backups/trip-hub-YYYYMMDD.db` (consistent copy while running, integrity checked) | Daily, and before every release | 30 days, off the server |
| Encryption key | Password manager or secret store, two separate places | When created or rotated | Always |
| Code | Git (each release is a commit) | Each release | Always |

Backups contain encrypted passport numbers; without the key they can't be read. Store backups and the key apart.

## 3. Rollback (bad release)

Use when a release causes a Critical or High problem.

1. Stop the app.
2. Check out and build the previous release commit (`git checkout <previous> && npm ci && npm run build`).
3. **If the release added a migration:** restore the pre-release backup, because older code doesn't know newer tables. Accept that data written since the release is lost, or copy it across by hand if it matters (new enquiries, payments).
   **If no migration was added:** keep the current database.
4. Start the app and run the smoke test from the [Deployment Plan](01-Deployment-Plan.md).
5. Record what happened in the [incident log](../07-Maintenance/03-Incident-and-Breach-Response.md).

Migrations only add tables and columns, so in most releases the previous code still runs against the newer database.

## 4. Restore (lost or damaged database)

1. Stop the app.
2. Copy the newest good backup to `DATABASE_PATH`; delete any old `-wal` and `-shm` files next to it.
3. Start the app and check `GET /api/health` returns `status: "ok"` with the schema current (the backup script already checked the copy's integrity).
4. Run the smoke test; check the newest enquiries and payments against the provider's records and emails.
5. Tell advisors what period may need re-entering.

## 5. Rehearsal record

| Date | What was rehearsed | Time taken | Result | By |
|---|---|---|---|---|
| | Restore from backup | | | |
| | Rollback of a release | | | |
