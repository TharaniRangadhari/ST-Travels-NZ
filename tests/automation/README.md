# UI automation suite

Playwright automation of the site as people use it, written with page objects. It runs against its own server and a fresh copy of the demo database, exactly like the e2e suite, so it never touches `npm run dev` data.

```
npm run test:automation          # this suite only
npx playwright test --project=automation -g "planner"   # one area
npx playwright test --project=automation --headed       # watch it run
npx playwright test --project=automation --ui           # step through with the Playwright UI
```

## Layout

| Folder | What's in it |
|---|---|
| `pages/` | One class per page or widget: `HomePage`, `PlannerPage`, `SearchPage`, `EnquiryPage`, `AuthPage`, `TripsPage`, `AssistantWidget`, `AdvisorQuestionBankPage`, all extending `BasePage` (header, footer, accessibility check). Locators live here, never in specs. |
| `support/fixtures.ts` | The suite's `test`: ready-made page objects in every test, `signInAs("client" \| "advisor")` (signs in through the API, which is faster than the form), and a distinct visitor address per test so rate limits don't spill between tests. |
| `support/test-data.ts` | Demo accounts (fake, seeded only in development and tests), date helpers and builders such as `enquiryData()`. |
| `specs/` | The tests, one file per area. |

## What it covers

| Spec | Journeys |
|---|---|
| `navigation` | Header links reach every section and mark the current page; signing in from a private page returns there |
| `home` | NZ places and photo credits, place cards, popular domestic routes |
| `planner` | Starter questions come from the question bank and are answered from it; typed visa question links SafeTravel; unknown questions offer bank questions; hand-over to an advisor carries the request; accessibility |
| `search` | Destination page, sample flights labelled as samples and sorted, same-airport refusal, "request this flight" fills the quote form |
| `enquiry` | Missing fields, bad dates, a visitor's request reaching the advisor inbox, prefilled details for signed-in clients |
| `assistant` | Panel loads on first open, answers from help answers, keeps the conversation, browse view, hidden on advisor pages and the planner |
| `client-trips` | Own trips list and trip page; another client's trip is a 404; staff pages are 403 |
| `advisor-question-bank` | Add a starter question and see it answered on the planner, take it out of use, review marks, refused insecure links and empty answers, accessibility |

## Writing a test

```ts
import { expect, test } from "../support/fixtures";

test("[TC-052] a starter is answered from the bank", async ({ planner }) => {
  await planner.open();
  await planner.starter("Long weekend in Queenstown").click();
  await expect(await planner.latestReply()).toContainText("Queenstown");
});
```

- Put the case numbers from the test-case PDF in square brackets in the title; `npm run test:coverage` picks them up.
- Add new locators to a page object, not to the spec.
- Tests must not depend on each other's data: create what you need (see `unique()`), and undo changes that other tests could see.
