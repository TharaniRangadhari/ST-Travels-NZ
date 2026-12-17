# Maintenance and Support Plan

| | |
|---|---|
| Version | 1.0 · 10/12/2026 |
| Starts | Week 12, after go-live |

## 1. Types of maintenance

| Type | Examples | How it's handled |
|---|---|---|
| Corrective | Bugs from users or monitoring | Logged in the defect log; fixed with a regression test; released per the [Deployment Plan](../06-Deployment/01-Deployment-Plan.md) |
| Adaptive | New Next.js or Node versions; provider API changes; new laws or entry rules | Monthly dependency check; rule-change tracker; read the framework's upgrade notes before upgrading |
| Perfective | Speed (see the [performance recommendations](../05-Testing/04-Performance-Test-Report.md#4-recommendations)), usability feedback | Weekly triage; prioritised with the owner |
| Preventive | Security updates, backup rehearsals, key rotation | Monthly and quarterly tasks in the [runbook](01-Operations-Runbook.md) |

## 2. Support levels

| Priority | Example | Response | Fix or workaround |
|---|---|---|---|
| P1 Critical | Site down; data exposed; payments wrong | 1 hour (business hours) | Same day; rollback if needed |
| P2 High | A journey broken for some users (e.g. quote can't be sent) | 4 hours | 2 working days |
| P3 Medium | Wrong behaviour with a workaround | 1 working day | Next release |
| P4 Low | Cosmetic, wording | 1 week | When convenient |

During a disruption with the site down, advisors fall back to phone and email with clients (NFR-07 manual fallback).

## 3. Content upkeep (advisors)

| Content | Where | How often |
|---|---|---|
| Help answers (trip assistant) | `/advisor/faqs` | Monthly review; after any rule change |
| Planner questions | `/advisor/plan-questions` | Monthly; add common questions from enquiries; retire stale ones by unticking "In use" |
| Official source links | Both of the above | Monthly link check (LR-04) |
| Legal pages | `src/app/legal` | When the lawyer advises |

Every edit clears the review mark unless the advisor ticks "Mark as reviewed by me", so unchecked changes stay visible.

## 4. Change management

1. Request recorded (who, what, why).
2. Owner prioritises.
3. Builder changes code with tests; a person reviews every AI-written change.
4. CI passes; staging check; release; release notes updated.
5. Changes to AI prompts or models re-run the evaluation question set before release (AI-08).

## 5. Monitoring

| What | Tool (to choose) | Alert to |
|---|---|---|
| Uptime | Better Stack or similar | Team chat channel |
| Errors | Sentry or host logs | Team chat channel |
| AI usage and refusals | `ai_usage` table; Langfuse or Helicone if needed | Weekly review |
| Email delivery | Provider dashboard | Weekly review |

## 6. End of life

If the product is retired: export client data on request, delete the database and backups after the retention period, revoke provider keys and the Claude key, and keep the audit log for as long as the law requires.
