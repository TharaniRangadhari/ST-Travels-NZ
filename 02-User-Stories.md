# User Stories and Acceptance Criteria

| | |
|---|---|
| Version | 1.0 · 10/12/2026 |
| Format | As a … I want … so that …, with Given / When / Then criteria. Case numbers (TC-…) are from *ST_Travels_NZ_Test_Cases.pdf*; the automated test that proves each is listed in [docs/TEST-COVERAGE.md](../../docs/TEST-COVERAGE.md). |

## Epic A: Accounts and access (FR-01)

**US-01 Sign in.** As a client I want to sign in so that I can see my trips.
- Given a registered client, when they sign in with the right email and password, then they reach the page they asked for (TC-001, TC-273).
- Given a wrong password or unknown email, when they sign in, then both get the same message (TC-004, TC-005).
- Given repeated failed sign-ins, when the limit is reached, then further attempts are slowed (TC-006, TC-199).

**US-02 Own trips only.** As a client I want my trips private so that no one else sees them.
- Given client A is signed in, when they open client B's trip address, then they get a not-found page and none of B's data (TC-007).
- Given a client, when they open any advisor page or advisor endpoint, then they are refused with 403 (TC-010).

## Epic B: Quote requests (FR-02)

**US-03 Request a quote.** As a visitor I want to send my trip details so that an advisor can quote.
- Given a complete form, when I send it, then I get a reference (ENQ-…) and it appears in the advisor inbox (TC-021, TC-034).
- Given missing fields, when I send, then each problem is shown against its field (TC-022).
- Given a return before departure, an expired passport or a future date of birth, when I send, then it is refused (TC-023, TC-037, TC-044).
- Given I'm signed in, when I open the form, then my name and email are filled in and the enquiry is linked to my account (TC-033).

## Epic C: Trip planner and question bank (FR-04, AI-01 to AI-05)

**US-04 Starter questions.** As a visitor I want ready-made questions so that I can see what the planner does.
- Given the question bank has featured questions, when I open the planner, then they show as "Try one of these" (TC-289).
- When I pick one, then I get its stored answer labelled "From our advisors' answers · prices not confirmed" (TC-052, TC-333).

**US-05 Ask my own question.** As a visitor I want to describe my trip so that I get a draft plan.
- Given AI is on, when I describe a trip, then I get a day-by-day draft labelled "AI draft · prices not confirmed".
- Given a visa, entry or health question, then the answer links the official source and states no rule as fact (TC-171).
- Given AI is off and nothing in the bank matches, then the planner says so and offers bank questions and an advisor (TC-057).

**US-06 Hand over.** As a visitor I want to pass my plan to an advisor so that I get real prices.
- Given a plan has been drafted, when I choose "Hand over to an advisor", then the quote form opens with my request in the notes (TC-053).

**US-07 Manage the question bank.** As an advisor I want to edit planner questions so that travellers get checked answers.
- When I add a question and tick "Show as a starter button", then it appears on the planner and is answered from the bank.
- When I untick "In use", then it no longer appears or answers.
- When I save without "Mark as reviewed", then it shows "Not reviewed".
- Given a source that isn't https or an empty answer, when I save, then the fields are marked with errors.

## Epic D: Quotes and approvals (FR-05, FR-06, LR-01)

**US-08 Build a quote.** As an advisor I want to build a quote in NZD so that the client can choose an option.
- Given an enquiry, when I add options with prices, terms and a source, then totals are calculated in cents and shown in NZD.
- Given a zero price or no options, then it can't be sent (TC-066, TC-072).
- When I approve and send, then a trip is created, the client is emailed and the approval is audited.

**US-09 Approve drafts.** As an advisor I want to review AI drafts so that nothing unchecked reaches a client.
- Given a pending draft, when I edit and approve it, then the edited text is sent and the original kept (TC-078, TC-080).
- Given a rejected draft, then it is never sent; a draft can be decided only once (TC-079, TC-082).

## Epic E: Payments (FR-07, NFR-03)

**US-10 Pay a deposit.** As a client I want to pay a deposit so that my trip is held.
- Given I've chosen an option, when I haven't accepted the terms, then "Pay deposit" is disabled (TC-063).
- When I pay, then the server sets the amount and a retried click charges once (TC-087, TC-090, TC-097).
- Given a declined card, then I see why and nothing is charged.

## Epic F: Reminders and disruptions (FR-08, FR-09)

**US-11 Reminders.** As a client I want reminders so that I don't miss a deadline.
- Given a reminder due within 3 days, when the hourly job runs, then one email is sent, once, never with a passport number (TC-102, TC-103, TC-104, TC-110, TC-114).

**US-12 Disruption alert.** As an advisor I want flight changes flagged with a drafted message so that I can tell the client fast.
- Given a flight change, when the check runs, then an alert is raised; I can draft a message, edit and approve it, and mark the alert handled (TC-120, TC-121, TC-231).

## Epic G: Privacy (FR-03, NFR-02, LR-03)

**US-13 My data.** As a client I want to download or delete my data so that I control it.
- When I export, then I get my account, trips and messages as a file; when I delete my account, then my data is removed (TC-202, TC-204).
- Passport numbers are stored encrypted (TC-040) and full numbers deleted 30 days after the trip.

## Epic H: Website (WS)

**US-14 Find my way.** As a visitor I want clear navigation so that I can reach any section.
- The current page is marked in the menu (TC-246); a skip link reaches the main content (TC-256); every public page offers "Get a quote" and passes automated accessibility checks (TC-209, TC-271).
- Unknown addresses return a friendly 404 (TC-275); private pages redirect to sign in (TC-273).
