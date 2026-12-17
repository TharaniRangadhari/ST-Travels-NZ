# User Acceptance Test (UAT) Plan

| | |
|---|---|
| Version | 1.0 · 10/12/2026 |
| When | Weeks 11–12, on staging with synthetic data |
| Who | 2+ advisors, the product owner, 5–10 pilot clients |
| Sign-off | Product owner |

## 1. Scenarios

| # | Who | Scenario | Pass when |
|---|---|---|---|
| U1 | Pilot client | Find a place in NZ, look at sample flights, request a quote | The request arrives in the advisor inbox with the right details; the client understood fares were samples |
| U2 | Pilot client | Use the planner: pick a starter, ask your own question, hand over to an advisor | Answers are useful and clearly labelled; hand-over carries the request; no price or rule stated as fact |
| U3 | Pilot client | Ask the trip assistant three real questions | Each gets a sensible answer or a clear route to an advisor |
| U4 | Advisor | Take a new enquiry, build a quote with two options, send it | Totals right in NZD; client receives the quote email |
| U5 | Pilot client | Open the quote, choose an option, accept terms, pay the deposit (test mode) | Receipt shown; amount matches the quote; trip shows "Deposit paid" |
| U6 | Advisor | Handle a disruption alert: draft, edit, approve | Client gets the edited text only; alert can be marked handled |
| U7 | Advisor | Review and edit help answers and planner questions; mark reviewed | Changes appear on the next question; review marks shown |
| U8 | Advisor | Judge 30 planner and assistant answers against official sources | Pass mark (agreed before the test) met (AI-08) |
| U9 | Pilot client | Download your data, then delete your account | File contains your data; account gone |
| U10 | Pilot client (screen reader or keyboard user) | Complete U1 with a screen reader or keyboard only | Task completed without help |
| U11 | Pilot client | Complete U1 and U5 on your own phone | Task completed; nothing cut off |

## 2. Feedback questions

1. Was it clear when you were reading an AI draft or a checked answer?
2. Was the hand-off to an advisor clear? (Objective O5)
3. What, if anything, would stop you booking through this site?

## 3. Defects

Raise each problem with steps and a screenshot; the builder logs it in the [Defect Log](03-Defect-Log.md). Critical and high defects must be fixed and re-tested before sign-off.

## 4. Sign-off

| Role | Name | Result | Date |
|---|---|---|---|
| Product owner | | | |
| Advisor | | | |
