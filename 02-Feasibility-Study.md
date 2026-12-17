# Feasibility Study

| | |
|---|---|
| Version | 1.0 · 10/12/2026 · Draft |
| Related | [Project Charter](01-Project-Charter.md), [Risk Register](04-Risk-Register.md) |

## 1. Technical feasibility: **Feasible**

| Question | Finding |
|---|---|
| Can a small team build and run it? | Yes. One Next.js 16 application (website, API and server pages together), with SQLite through Node's built-in driver: no separate database server to run. |
| Can AI drafting be kept safe? | Yes. The AI only drafts. Drafts are stored as pending and reach a client only after an advisor approves them; approvals go in the audit log. A question bank and help-answer store give checked answers without AI. |
| Does it work without AI? | Yes. With `AI_ENABLED=0` the planner answers from the question bank and offers its questions; drafts use built-in samples. |
| Can sensitive data be protected? | Yes. Passport numbers are encrypted with AES-256-GCM, only the last characters are shown, and full numbers are deleted 30 days after a trip. |
| Integrations | Payment, email and flight-status sit behind adapters with test and mock versions, so the product is complete and testable before providers are chosen. |

**Limits to plan for:** SQLite suits one server with a persistent disk. If the agency outgrows that (several app servers), move to managed Postgres; all SQL is in `src/lib/server/repo`, which keeps that move contained.

## 2. Operational feasibility: **Feasible with training**

- Advisors work in one workbench: enquiries, quote builder, approvals, alerts, outbox, assistant answers and planner questions.
- The approval step adds a few seconds per message but is the legal safeguard (LR-01).
- Staff need a short walkthrough; see [docs/ADVISOR-GUIDE.md](../../docs/ADVISOR-GUIDE.md).

## 3. Economic feasibility: **Feasible, costs to confirm**

| Cost | Type | Notes |
|---|---|---|
| Hosting with a persistent disk | Monthly | Small VM or platform plan in an NZ or agreed region |
| Claude API | Per use | Capped by `AI_DAILY_REQUEST_LIMIT`; prompts are cached |
| Payment provider | Per transaction | Stripe or Windcave; fees to confirm |
| Email provider | Monthly or per message | Postmark or Amazon SES |
| Flight-status feed | Monthly | To confirm; mocked until chosen |
| Legal review | One-off | Launch pages and rules list |

Benefits: faster quotes, fewer missed enquiries and fewer document problems (baselines in week 3).

## 4. Legal feasibility: **Feasible with controls**

| Law | Control in the product |
|---|---|
| Consumer Guarantees Act | Advisor approves every client-facing AI output (LR-01) |
| Fair Trading Act | No prices stated as fact; sample fares labelled "Sample fares, not live prices" (LR-02) |
| Privacy Act 2020 | Minimum data, encryption, masking, data export and deletion, retention purge (LR-03) |
| Entry and health rules | Linked to official sources such as SafeTravel, never stated as fact (LR-04) |

## 5. Schedule feasibility: **Tight**

The 12-week plan is tight for the full scope. Mitigation agreed in the requirements: cut to fit 8 build weeks and defer FR-09 (booking import) and FR-13 (live links) first.

## 6. Recommendation

Proceed. The core product is feasible now with mock adapters. Go-live depends on the owner choosing providers and the lawyer approving the launch pages (see [docs/LAUNCH-CHECKLIST.md](../../docs/LAUNCH-CHECKLIST.md)).
