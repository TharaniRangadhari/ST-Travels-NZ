import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import { DEMO_PASSWORD, users } from "../automation/support/test-data";

// Smoke suite: a short, read-only check that a release is alive and safe to open to clients.
// Run it after every deployment, against any environment:
//
//   npm run test:smoke                                          (local test server, demo data)
//   $env:SMOKE_BASE_URL="https://staging.example"; npm run test:smoke   (a deployed site)
//
// It creates no enquiries, accounts, payments or emails, so it is safe on production.
// Sign-in checks run only with an account to use: the demo accounts on the local test server
// (or SMOKE_USE_DEMO_ACCOUNTS=1 on a demo build), or SMOKE_CLIENT_EMAIL / SMOKE_CLIENT_PASSWORD
// and SMOKE_ADVISOR_EMAIL / SMOKE_ADVISOR_PASSWORD for a real site.
// Each test name starts with its smoke id (SMK-nn) so the execution report can refer to it.

const remote = !!process.env.SMOKE_BASE_URL;
const demo = !remote || process.env.SMOKE_USE_DEMO_ACCOUNTS === "1";
const accounts = {
  client: demo ? { email: users.client.email, password: DEMO_PASSWORD } : creds("CLIENT"),
  advisor: demo ? { email: users.advisor.email, password: DEMO_PASSWORD } : creds("ADVISOR"),
};
// On the shared local test server (which trusts X-Forwarded-For) the smoke run appears as its
// own visitor, so the other suites' rate-limit tests can't spill into it. Deployed sites ignore it.
const visitor = `10.250.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}`;
test.use({ extraHTTPHeaders: remote ? {} : { "X-Forwarded-For": visitor } });

function creds(role: string) {
  const email = process.env[`SMOKE_${role}_EMAIL`];
  const password = process.env[`SMOKE_${role}_PASSWORD`];
  return email && password ? { email, password } : null;
}

/** Opens a page and fails on server errors, browser console errors and broken same-site files. */
async function openCleanly(page: Page, path: string) {
  const problems: string[] = [];
  const origin = new URL(test.info().project.use.baseURL!).origin;
  page.on("console", (m) => {
    if (m.type() === "error") problems.push(`console: ${m.text().slice(0, 200)}`);
  });
  page.on("pageerror", (e) => problems.push(`script error: ${e.message.slice(0, 200)}`));
  page.on("response", (r) => {
    if (r.status() >= 400 && r.url().startsWith(origin) && r.request().resourceType() !== "document") {
      problems.push(`${r.status()} ${new URL(r.url()).pathname}`);
    }
  });
  const started = Date.now();
  const response = await page.goto(path, { waitUntil: "load" });
  const ms = Date.now() - started;
  // When the main content appeared (Largest Contentful Paint). Pages that stream slow sections
  // in later show their content well before the browser's "load" event.
  const lcp = await page.evaluate(() => new Promise<number>((resolve) => {
    new PerformanceObserver((list) => resolve(list.getEntries().at(-1)?.startTime ?? 0)).observe({ type: "largest-contentful-paint", buffered: true });
    setTimeout(() => resolve(0), 500);
  }));
  test.info().annotations.push({ type: "load time", description: `${path} ${ms} ms` });
  if (lcp) test.info().annotations.push({ type: "content time", description: `${path} ${Math.round(lcp)} ms` });
  return { response, problems, ms };
}

async function signIn(request: APIRequestContext, baseURL: string, account: { email: string; password: string }) {
  const res = await request.post("/api/auth/login", { data: account, headers: { Origin: new URL(baseURL).origin } });
  expect(res.status(), "sign-in should succeed").toBe(200);
  // Over https the session cookie must be the locked-down __Host- form: Secure, path=/, no Domain.
  if (baseURL.startsWith("https://")) {
    const cookie = res.headersArray().find((h) => h.name.toLowerCase() === "set-cookie" && h.value.startsWith("__Host-tth_session="))?.value ?? "";
    expect(cookie, "the session cookie should be __Host-tth_session").not.toBe("");
    expect(cookie).toMatch(/;\s*Secure/i);
    expect(cookie).toMatch(/;\s*HttpOnly/i);
    expect(cookie).toMatch(/;\s*Path=\//i);
    expect(cookie).not.toMatch(/;\s*Domain=/i);
  }
}

test.describe("Smoke: platform", () => {
  test("SMK-01 health check reports the server and database as healthy", async ({ request }) => {
    const res = await request.get("/api/health");
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.status).toBe("ok");
    expect(body.checks.database).toBe("ok");
    const [have, want] = String(body.checks.schema).split("/");
    expect(have, "all database migrations applied").toBe(want);
    expect(res.headers()["cache-control"]).toContain("no-store");
    test.info().annotations.push({ type: "version", description: String(body.version) });
  });

  test("SMK-02 security headers are sent and the framework is not advertised", async ({ request }) => {
    const res = await request.get("/");
    const h = res.headers();
    expect(h["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(h["x-content-type-options"]).toBe("nosniff");
    expect(h["x-frame-options"]).toBe("DENY");
    expect(h["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(h["x-powered-by"]).toBeUndefined();
    if (remote && process.env.SMOKE_BASE_URL!.startsWith("https://")) {
      expect(h["strict-transport-security"]).toContain("max-age=");
    }
  });

  test("SMK-03 robots.txt, sitemap and icons are served", async ({ request }) => {
    const robots = await request.get("/robots.txt");
    expect(robots.status()).toBe(200);
    expect(await robots.text()).toContain("Sitemap:");
    const sitemap = await request.get("/sitemap.xml");
    expect(sitemap.status()).toBe(200);
    expect(await sitemap.text()).toContain("<urlset");
    expect((await request.get("/icon")).status()).toBe(200);
  });

  test("SMK-04 unknown pages answer 404 with the friendly page", async ({ page }) => {
    const res = await page.goto("/no-such-page-smoke");
    expect(res?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });
});

test.describe("Smoke: public pages", () => {
  const pages: [string, RegExp][] = [
    ["/", /planned properly/i],
    ["/overseas", /from Aotearoa/i],
    ["/plan", /Trip planner/],
    ["/enquiry", /Tell us about your trip/],
    ["/legal", /Terms, privacy/],
    ["/login", /Sign in/],
    ["/signup", /Create your account/],
  ];
  for (const [path, heading] of pages) {
    test(`SMK-05 ${path} loads without errors`, async ({ page }) => {
      const { response, problems } = await openCleanly(page, path);
      expect(response?.status()).toBe(200);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
      await expect(page.locator("#main")).toBeVisible();
      expect(problems, "no console errors or broken files").toEqual([]);
    });
  }

  test("SMK-06 search shows a place, and sample flights are labelled as samples", async ({ page }) => {
    const { response } = await openCleanly(page, "/search?type=places&q=Rarotonga");
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Rarotonga");
    const flights = await openCleanly(page, "/search?type=flights&from=Auckland&to=Sydney&trip=return&adults=2&children=0");
    expect(flights.response?.status()).toBe(200);
    await expect(page.getByText("Sample fares, not live prices.")).toBeVisible();
  });
});

test.describe("Smoke: key features", () => {
  test("SMK-07 planner answers a starter question from the question bank", async ({ page }) => {
    await openCleanly(page, "/plan");
    const starters = page.getByText("Try one of these").locator("..").getByRole("button");
    await expect(starters.first()).toBeVisible();
    await starters.first().click();
    await expect(page.getByText("From our advisors' answers").first()).toBeVisible({ timeout: 20_000 });
  });

  test("SMK-08 trip assistant opens and answers a question", async ({ page }) => {
    await openCleanly(page, "/");
    await page.getByRole("button", { name: /Ask about your trip/ }).click();
    const panel = page.getByRole("dialog", { name: "Trip assistant" });
    await expect(panel).toBeVisible({ timeout: 15_000 });
    await page.locator("#chat-input").fill("How do I pay a deposit?");
    await page.locator("#chat-input").press("Enter");
    await expect(panel.getByText(/deposit/i).nth(1)).toBeVisible({ timeout: 15_000 });
  });

  test("SMK-09 public APIs answer", async ({ request, baseURL }) => {
    const plan = await request.get("/api/plan");
    expect(plan.status()).toBe(200);
    const { starters } = await plan.json();
    expect(starters.length).toBeGreaterThan(0);
    const reply = await request.post("/api/plan", {
      data: { messages: [{ role: "user", content: starters[0].question }], questionId: starters[0].id },
      headers: { Origin: new URL(baseURL!).origin },
    });
    expect(reply.status()).toBe(200);
    expect((await reply.json()).mode).toBe("bank");
    const faqs = await request.get("/api/faqs");
    expect(faqs.status()).toBe(200);
    const chat = await request.post("/api/chat", { data: { message: "Do I need travel insurance?" }, headers: { Origin: new URL(baseURL!).origin } });
    expect(chat.status()).toBe(200);
    expect((await chat.json()).answer.text.length).toBeGreaterThan(20);
  });
});

test.describe("Smoke: access control", () => {
  test("SMK-10 private pages send signed-out visitors to sign in", async ({ page }) => {
    for (const path of ["/trips", "/account", "/advisor"]) {
      await page.goto(path);
      await expect(page, `${path} redirects`).toHaveURL(/\/login\?next=/);
    }
  });

  test("SMK-11 private APIs refuse visitors, other sites and missing secrets", async ({ request }) => {
    expect((await request.get("/api/trips")).status()).toBe(401);
    expect((await request.get("/api/enquiries")).status()).toBe(401);
    expect((await request.get("/api/plan/questions")).status()).toBe(401);
    expect((await request.post("/api/cron/maintenance")).status()).toBe(401);
    const crossSite = await request.post("/api/enquiries", { data: {}, headers: { Origin: "https://evil.example" } });
    expect(crossSite.status()).toBe(403);
  });

  test("SMK-12 a client can sign in and see their trips", async ({ page, baseURL }) => {
    test.skip(!accounts.client, "No client account given (SMOKE_CLIENT_EMAIL / SMOKE_CLIENT_PASSWORD).");
    await signIn(page.request, baseURL!, accounts.client!);
    const { response, problems } = await openCleanly(page, "/trips");
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(problems).toEqual([]);
    expect((await page.request.get("/advisor")).status(), "clients can't open the workbench").toBe(403);
  });

  test("SMK-13 an advisor can open the workbench", async ({ page, baseURL }) => {
    test.skip(!accounts.advisor, "No advisor account given (SMOKE_ADVISOR_EMAIL / SMOKE_ADVISOR_PASSWORD).");
    await signIn(page.request, baseURL!, accounts.advisor!);
    for (const path of ["/advisor", "/advisor/enquiries", "/advisor/approvals", "/advisor/plan-questions"]) {
      const { response, problems } = await openCleanly(page, path);
      expect(response?.status(), path).toBe(200);
      expect(problems, path).toEqual([]);
    }
  });
});
