# Operations Runbook

| | |
|---|---|
| Version | 1.0 · 10/12/2026 |
| For | Whoever runs the site day to day |

## 1. Routine tasks

| When | Task | How |
|---|---|---|
| Every minute (automatic) | Health check | Uptime monitor and Docker call `GET /api/health` |
| Hourly (automatic) | Maintenance job: flight checks, reminder emails, expired sessions, passport purge | Scheduler calls `POST /api/cron/maintenance`; response shows counts |
| Daily (automatic) | Database backup | See [Rollback and Recovery](../06-Deployment/02-Rollback-and-Recovery-Plan.md) |
| Daily | Glance at error logs and the email outbox for failures | Host logs; `/advisor/outbox` |
| Weekly | Feedback triage with an advisor | Log issues; plan fixes |
| Weekly | Check AI usage against the daily cap | `ai_usage` table |
| Monthly | Rule-change check (LR-07): entry rules, airline policies, consumer law, TAANZ | Update help answers and planner questions; the owner approves |
| Monthly | Dependency updates and security advisories | `npm outdated`, `npm audit`; full test run |
| Quarterly | Restore a backup to a test machine and time it | Record in the rehearsal table |

## 2. Common problems

| Symptom | Likely cause | Action |
|---|---|---|
| Site won't start: "DATA_ENCRYPTION_KEY" error | Key missing in production | Set it from the secret store (never generate a new one: old passport numbers would be unreadable) |
| "database is locked" errors | A long backup or manual query holding a lock | Wait; use `.backup` rather than copying the file; the app waits up to 5 s |
| Planner says "I can't draft a new plan right now" | AI off, daily cap reached, or Claude unavailable | Check `AI_ENABLED`, `ai_usage` and the Anthropic status page; the question bank keeps answering |
| No reminder emails | Job not running or email provider failing | Call the job by hand with the secret; check the outbox and provider logs |
| Clients get 429 "too many requests" | Rate limits; or all visitors share one address behind a proxy | If behind your own proxy, set `TRUST_PROXY=1` |
| Place search empty | Photon or Wikipedia down or blocking | Backup engine takes over for towns; consider hosting Photon |
| Advisor sees no new enquiries | Status filter | Use the "All" tab; check the audit log for the enquiry id |

## 3. Useful commands (on the server)

```powershell
# Run maintenance now
curl.exe -X POST -H "Authorization: Bearer $env:CRON_SECRET" https://YOUR-SITE/api/cron/maintenance
```

```powershell
# Make a signed-up staff member an advisor
npm run db:make-advisor -- name@sttravels.co.nz
```

```powershell
# Sign everyone out (after a security incident)
sqlite3 $env:DATABASE_PATH "DELETE FROM sessions;"
```

```powershell
# Recent audit entries
sqlite3 $env:DATABASE_PATH "SELECT at, actor_label, action FROM audit_log ORDER BY id DESC LIMIT 50;"
```

## 4. Contacts

| Need | Who |
|---|---|
| Site down or data issue | Builder on call (to fill in) |
| Advice, approvals, client contact | Advisor on duty (to fill in) |
| Privacy breach decision | Product owner |
| Provider outage | Provider support (to fill in once chosen) |
