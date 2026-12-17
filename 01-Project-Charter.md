# Project Charter: TS Trip Hub (ST Trip Hub)

| | |
|---|---|
| Document | Project Charter |
| Version | 1.0 |
| Date | 10/12/2026 |
| Status | Draft for owner sign-off |
| Source | *ST Travels NZ – Requirements Document (ST Trip Hub)*, 22/11/2026 |

## 1. Purpose

ST Travels NZ is an independent New Zealand travel agency. Travellers now plan trips with AI tools, but AI can't finish a booking or untangle airline rules, so people come back to a human agent when plans change. Advisors do that rescue work by hand.

TS Trip Hub is a website and staff workbench where **AI drafts and a person approves**. Clients plan trips, request quotes, pay deposits and get reminders. Advisors build quotes, approve AI drafts and handle flight disruptions from one place.

## 2. Objectives

| # | Objective | Measure | Target |
|---|---|---|---|
| O1 | Faster quotes | Time from enquiry to quote sent | Set after the week-3 baseline |
| O2 | Fewer missed enquiries | Enquiries answered the same day | Set after the week-3 baseline |
| O3 | Fewer document problems | Travellers with a trip date who have passport and payment reminders | All of them |
| O4 | Safe AI use | AI answers that pass the advisor-checked question set | Pass mark agreed before testing |
| O5 | Client trust | Clients who say the hand-off to an advisor was clear | Measured in the 5-client prototype test and the pilot |

## 3. Scope

**In scope (MVP)**

- Public website: New Zealand and overseas destinations, place and sample-flight search, quote request, AI trip planner, trip assistant chat, legal pages.
- Client area: sign-up and sign-in, my trips, quote options, deposit payment (test mode), messages with the advisor, account and data export or deletion.
- Advisor workbench: enquiry inbox, quote builder, AI draft approvals, disruption watch, email outbox, editing assistant answers and the planner question bank.
- Reminder emails, flight-status checks and data clean-up on an hourly job.

**Out of scope (MVP)**

- Live links into the agency's booking system (FR-13).
- Fully automatic booking by AI.
- Any AI answer a client sees without advisor approval.
- Proposed items FR-14 to FR-19 and LR-08 until the owner decides.

## 4. Stakeholders

| Role | Who | Interest |
|---|---|---|
| Product owner | Agency owner or manager | Scope, sign-off of exit criteria and go-live |
| Advisors | ST Travels NZ staff | Quotes, approvals, alerts, client messages |
| Clients | Travellers and the family member booking for a group | Plan, quote, pay, reminders, help when plans change |
| Builder and QA | Build team | Build, test, automate, document |
| Legal reviewer | A NZ lawyer | Rules text, privacy policy and terms before launch |

## 5. Constraints

- 12-week plan (W1–W12), with a person checking each gate before the next phase.
- No real passport or card data in development, testing, prompts or logs.
- The agency stays responsible for advice (Consumer Guarantees Act), so every client-facing AI output is approved by an advisor.
- NZ localisation: NZD, dd/mm/yyyy, NZ English, macrons kept intact.
- Third-party data (payments, flight status, bookings) may be limited or costly; adapters are mocked until the agency chooses providers.

## 6. Assumptions

- ST Travels NZ is an independent NZ agency; size, systems, client mix and TAANZ membership are still to confirm.
- First target clients are family and visiting-friends-and-relatives (VFR) travel.
- Claude is the AI service; prompts are version-controlled and spending is capped.

## 7. Deliverables

| Phase | Deliverable | Where |
|---|---|---|
| Plan | Charter, feasibility, plan, risk register | `Documents/01-Planning` |
| Requirements | SRS, user stories, traceability matrix | `Documents/02-Requirements` |
| Design | Architecture, detailed design, database, API, UI, security | `Documents/03-Design` |
| Build | Working application and its source | repository root |
| Test | Strategy, results, defects, performance, accessibility, UAT plan; automated suites | `Documents/05-Testing`, `tests/` |
| Deploy | Deployment and rollback plans, launch checklist | `Documents/06-Deployment`, `docs/LAUNCH-CHECKLIST.md` |
| Maintain | Runbook, support plan, incident response | `Documents/07-Maintenance` |

## 8. Success criteria (go-live)

- All Must requirements pass their test cases; every failed case is fixed or consciously deferred.
- No critical or high security issues open; passport data encrypted and absent from logs and prompts.
- AI evaluation meets the pass mark, judged by an advisor against official sources.
- Accessibility checks pass, including a manual keyboard and screen-reader pass.
- A backup restored and a rollback rehearsed once.
- The lawyer has approved the launch pages and the owner has signed the go-live checklist.

## 9. Approval

| Role | Name | Decision | Date |
|---|---|---|---|
| Product owner | | | |
| Builder and QA | | | |
