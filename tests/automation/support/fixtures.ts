import { test as base, expect } from "@playwright/test";
import { AdvisorQuestionBankPage } from "../pages/AdvisorQuestionBankPage";
import { AssistantWidget } from "../pages/AssistantWidget";
import { AuthPage } from "../pages/AuthPage";
import { EnquiryPage } from "../pages/EnquiryPage";
import { HomePage } from "../pages/HomePage";
import { PlannerPage } from "../pages/PlannerPage";
import { SearchPage } from "../pages/SearchPage";
import { TripsPage } from "../pages/TripsPage";
import { DEMO_PASSWORD, users, type Role } from "./test-data";

// The automation suite's `test`: every spec gets ready-made page objects, plus
// `signInAs(role)`, which signs in through the API (fast) rather than the sign-in form.

interface Fixtures {
  home: HomePage;
  planner: PlannerPage;
  search: SearchPage;
  enquiry: EnquiryPage;
  auth: AuthPage;
  trips: TripsPage;
  assistant: AssistantWidget;
  questionBank: AdvisorQuestionBankPage;
  signInAs: (role: Role) => Promise<void>;
}

let visitor = 0;

export const test = base.extend<Fixtures>({
  // Each test looks like a different visitor to the server's per-address rate limits
  // (the test server trusts X-Forwarded-For), so tests never throttle each other.
  page: async ({ page }, use) => {
    await page.setExtraHTTPHeaders({ "x-forwarded-for": `198.51.100.${(++visitor % 250) + 1}` });
    await use(page);
  },
  home: async ({ page }, use) => use(new HomePage(page)),
  planner: async ({ page }, use) => use(new PlannerPage(page)),
  search: async ({ page }, use) => use(new SearchPage(page)),
  enquiry: async ({ page }, use) => use(new EnquiryPage(page)),
  auth: async ({ page }, use) => use(new AuthPage(page)),
  trips: async ({ page }, use) => use(new TripsPage(page)),
  assistant: async ({ page }, use) => use(new AssistantWidget(page)),
  questionBank: async ({ page }, use) => use(new AdvisorQuestionBankPage(page)),
  signInAs: async ({ page, baseURL }, use) => {
    await use(async (role) => {
      // page.request shares the browser context's cookies, so the session carries over to the page.
      const res = await page.request.post("/api/auth/login", {
        data: { email: users[role].email, password: DEMO_PASSWORD },
        headers: { origin: baseURL! },
      });
      expect(res.status(), `sign in as ${role}`).toBe(200);
    });
  },
});

export { expect };
