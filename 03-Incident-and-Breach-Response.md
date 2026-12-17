# Incident and Privacy Breach Response

| | |
|---|---|
| Version | 1.0 · 10/12/2026 · Needs review by the owner and a lawyer |
| Related | [docs/PRIVACY.md](../../docs/PRIVACY.md), [Operations Runbook](01-Operations-Runbook.md) |

## 1. What counts as an incident

- The site or a key journey (quote request, deposit, sign-in, workbench) is down.
- Wrong money: a wrong amount charged or a double charge.
- A client sees AI text that no advisor approved, or advice that is wrong.
- **Privacy breach:** personal information is accessed, disclosed, changed or lost without permission (Privacy Act 2020).

## 2. Steps

1. **Contain**
   - Take the affected part offline if needed.
   - Sign everyone out: `DELETE FROM sessions`.
   - Rotate `CRON_SECRET`, the Anthropic key and the provider keys.
   - If the encryption key may have leaked, re-encrypt passport numbers with a new key.
2. **Assess**
   - What happened, when, and which data and people are affected. Use the server logs and the audit log.
   - Could it cause serious harm?
3. **Notify**
   - If serious harm is likely, notify the **Office of the Privacy Commissioner** and the affected people as soon as practicable, using the Commissioner's NotifyUs tool (Privacy Act 2020, Part 6).
   - For wrong charges, contact the client and the payment provider.
4. **Recover**
   - Fix the cause.
   - Add a regression test.
   - Release.
   - Restore data from backup if needed.
5. **Review**
   - Within a week: what happened, why, and what changes.
   - Record it below.

## 3. Roles

| Role | Does |
|---|---|
| Product owner | Decides on notification; speaks to clients and the Commissioner |
| Builder on call | Contains, investigates and fixes |
| Advisor on duty | Handles client calls; manual fallback for bookings |

## 4. Incident log

| Date | Summary | Severity | Data affected | Notified | Fix | Review done |
|---|---|---|---|---|---|---|
| | | | | | | |
