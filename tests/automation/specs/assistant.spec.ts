import { expect, test } from "../support/fixtures";

// The floating trip assistant. Its chat panel loads only when first opened.
test.describe("trip assistant", () => {
  test("loads its panel on first open and answers from the help answers", async ({ home, assistant, page }) => {
    await home.open();
    await expect(assistant.panel).toHaveCount(0); // not loaded yet
    await assistant.open();
    await expect(assistant.input).toBeFocused();
    await assistant.ask("how much luggage can i bring");
    await expect(assistant.panel.getByText("From our help answers").last()).toBeVisible();
    await expect(page.getByText(/baggage|luggage/i).last()).toBeVisible();
  });

  test("keeps the conversation when closed and reopened", async ({ home, assistant }) => {
    await home.open();
    await assistant.open();
    await assistant.ask("Can I cancel and get a refund?");
    await expect(assistant.panel.getByText("Can I cancel and get a refund?").first()).toBeVisible();
    await assistant.close();
    await assistant.open();
    await expect(assistant.panel.getByText("Can I cancel and get a refund?").first()).toBeVisible();
  });

  test("browse questions lists topics from the help answers", async ({ home, assistant }) => {
    await home.open();
    await assistant.open();
    await assistant.panel.getByRole("tab", { name: "Browse questions" }).click();
    await expect(assistant.panel.locator("button[aria-expanded]").first()).toBeVisible();
  });

  test("is not shown on the advisor workbench or the planner", async ({ signInAs, assistant, page }) => {
    await page.goto("/plan");
    await expect(assistant.launcher).toHaveCount(0);
    await signInAs("advisor");
    await page.goto("/advisor");
    await expect(assistant.launcher).toHaveCount(0);
  });
});
