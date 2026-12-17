import { expect, test } from "../support/fixtures";
import { unique } from "../support/test-data";

// Advisors manage the planner's question bank; travellers see changes on their next visit.
test.describe("advisor: planner question bank", () => {
  test.beforeEach(async ({ signInAs }) => {
    await signInAs("advisor");
  });

  test("an advisor adds a starter question and travellers get its answer", async ({ questionBank, planner, page }) => {
    const question = `Weekend in Napier for the Art Deco festival ${unique("q")}`;
    await questionBank.open();
    await questionBank.add({
      label: "In New Zealand",
      question,
      answer: "Here's an easy Art Deco weekend in Napier.",
      days: ["Day 1: Fly to Napier and take the Art Deco walking tour.", "Day 2: Marine Parade, then a winery lunch."],
      sources: ["Napier i-SITE | https://www.napiernz.com"],
      keywords: ["napier", "art deco", "hawke's bay"],
      starter: true,
    });
    const entry = questionBank.entry(question);
    await expect(entry.getByText("Starter button")).toBeVisible();
    await expect(entry.getByText(/Reviewed by Priya Sharma/)).toBeVisible();

    await planner.open();
    await planner.starter(question).click();
    const reply = await planner.latestReply();
    await expect(reply).toContainText("Art Deco weekend in Napier");
    await expect(reply.locator("ol > li")).toHaveCount(2);
    await expect(reply.getByRole("link", { name: /Napier i-SITE/ })).toBeVisible();

    // Taking it out of use removes the starter.
    await page.goBack();
    await questionBank.open();
    await questionBank.edit(question, { inUse: false });
    await expect(questionBank.entry(question).getByText("Not in use")).toBeVisible();
    await planner.open();
    await expect(planner.starter(question)).toHaveCount(0);
  });

  test("an edit without the review tick shows as not reviewed", async ({ questionBank }) => {
    await questionBank.open();
    const q = "A week in Rarotonga for a couple in May";
    await questionBank.page.getByRole("button", { name: `Edit ${q}` }).click();
    const form = questionBank.page.getByRole("form", { name: `Edit ${q}` });
    await form.getByLabel("Mark as reviewed by me").uncheck();
    await form.getByRole("button", { name: "Save" }).click();
    await expect(questionBank.entry(q).getByText("Not reviewed")).toBeVisible();
  });

  test("insecure links and an empty answer are refused with field errors", async ({ questionBank }) => {
    await questionBank.open();
    const form = await questionBank.saveExpectingError("Do I need travel insurance?", { answer: "", sources: ["Insurer | http://insecure.example"] });
    await expect(form.getByLabel("Answer", { exact: true })).toHaveAttribute("aria-invalid", "true");
    await expect(form.getByLabel(/Official sources/)).toHaveAttribute("aria-invalid", "true");
    await expect(form.getByText("Use a full https:// link.")).toBeVisible();
  });

  test("[TC-195] the question bank page is accessible", async ({ questionBank }) => {
    await questionBank.open();
    await questionBank.expectAccessible();
  });
});
