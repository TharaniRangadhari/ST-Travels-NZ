import { expect, test } from "../support/fixtures";

// The trip planner answers its starter questions from the question bank in the database.
test.describe("trip planner", () => {
  test("[TC-289] shows the question bank's starter questions", async ({ planner, page }) => {
    const { starters } = await (await page.request.get("/api/plan")).json();
    await planner.open();
    await expect(planner.starters).toHaveCount(starters.length);
    for (const s of starters) await expect(planner.starter(s.question)).toBeVisible();
  });

  const starterChecks = [
    { question: "Long weekend in Queenstown", expect: /Queenstown/, days: 4 },
    { question: "10-day family trip to the Gold Coast", expect: /Gold Coast/, days: 6 },
    { question: "Visiting family in Mumbai", expect: /3-week family visit/, days: 3 },
    { question: "What are the visa rules for the USA?", expect: /can't confirm visa or entry rules/, days: 0 },
  ];
  for (const c of starterChecks) {
    test(`[TC-052 TC-333] starter "${c.question}" is answered from the bank`, async ({ planner }) => {
      await planner.open();
      await planner.starter(c.question).click();
      const reply = await planner.latestReply();
      await expect(reply).toContainText(c.expect);
      await expect(planner.bankBadge(reply)).toBeVisible();
      await expect(reply.locator("ol > li")).toHaveCount(c.days);
      // Never a price stated as fact.
      expect(await reply.textContent()).not.toMatch(/\$\s?\d/);
    });
  }

  test("[TC-171] a typed visa question gets the official source, not a rule", async ({ planner }) => {
    await planner.open();
    await planner.ask("Do I need a visa for Japan?");
    const reply = await planner.latestReply();
    await expect(reply).toContainText("depend on your passport");
    await expect(reply.getByRole("link", { name: /SafeTravel/ })).toHaveAttribute("href", /^https:\/\/www\.safetravel\.govt\.nz/);
  });

  test("[TC-057] an unknown question offers bank questions instead of guessing", async ({ planner }) => {
    await planner.open();
    await planner.ask("What's the best llama trek in Peru?");
    const reply = await planner.latestReply();
    await expect(reply).toContainText("I can't draft a new plan right now");
    await planner.suggestion(reply, /Two weeks in Japan/).click();
    await expect(await planner.latestReply()).toContainText("first-timer's two weeks in Japan");
  });

  test("[TC-053] a drafted plan hands over to an advisor with the request filled in", async ({ planner, enquiry, page }) => {
    await planner.open();
    await expect(page.getByRole("button", { name: "Hand over to an advisor" })).toBeDisabled();
    await planner.starter("Long weekend in Queenstown").click();
    await planner.latestReply();
    await planner.handOverButton.click();
    await expect(page).toHaveURL(/\/enquiry\?.*source=plan/);
    await expect(enquiry.notes).toHaveValue(/From the trip planner: Long weekend in Queenstown/);
  });

  test("[TC-195] the planner page is accessible after a reply", async ({ planner }) => {
    await planner.open();
    await planner.starter("What are the visa rules for the USA?").click();
    await planner.latestReply();
    await planner.expectAccessible();
  });
});
