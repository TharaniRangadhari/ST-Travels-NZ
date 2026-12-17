import { expect, request as playwrightRequest, test, type APIRequestContext } from "@playwright/test";
import { ADVISOR, CLIENT, DEMO_PASSWORD, isoInDays } from "./helpers";

// API-level checks: fast, and they prove the server enforces the rules, not just the forms.
// Test titles carry the case numbers from ST_Travels_NZ_Test_Cases.pdf (see docs/TEST-COVERAGE.md).

const BASE = `http://localhost:${process.env.E2E_PORT ?? 3100}`;
const ORIGIN = { origin: BASE };
let ipCounter = 0;

async function session(email?: string, password = DEMO_PASSWORD): Promise<APIRequestContext> {
  // Each context looks like a different visitor (the test server trusts X-Forwarded-For), so
  // the per-IP rate limits apply per test rather than across the whole run.
  const ip = `203.0.113.${++ipCounter}`;
  const ctx = await playwrightRequest.newContext({ baseURL: BASE, extraHTTPHeaders: { ...ORIGIN, "x-forwarded-for": ip } });
  if (email) expect((await ctx.post("/api/auth/login", { data: { email, password } })).status()).toBe(200);
  return ctx;
}

const enquiry = (over: Record<string, unknown> = {}) => ({
  destination: "Rarotonga",
  depart: isoInDays(60),
  ret: isoInDays(67),
  budget: null,
  notes: "",
  contact: { name: "Api Tester", email: "api@example.test", phone: "" },
  travellers: [{ givenNames: "Api", surname: "Tester", matchesPassport: true }],
  source: "Enquiry form",
  ...over,
});

test.describe("accounts", () => {
  test("[TC-004 TC-005] wrong password and unknown email get the same message", async () => {
    const api = await session();
    const wrong = await api.post("/api/auth/login", { data: { email: CLIENT, password: "not-it-123" } });
    const unknown = await api.post("/api/auth/login", { data: { email: "nobody@example.test", password: "not-it-123" } });
    expect(wrong.status()).toBe(401);
    expect(unknown.status()).toBe(401);
    expect(await wrong.json()).toEqual(await unknown.json());
  });

  test("[TC-013 TC-015] duplicate email and weak password are refused", async () => {
    const api = await session();
    expect((await api.post("/api/auth/signup", { data: { name: "Dup", email: CLIENT, password: "letters-and-123" } })).status()).toBe(409);
    const weak = await api.post("/api/auth/signup", { data: { name: "Weak", email: "weak@example.test", password: "short" } });
    expect(weak.status()).toBe(422);
    expect((await weak.json()).fields.password).toBeTruthy();
  });

  test("[TC-016] email with capitals and spaces still signs in", async () => {
    await session(`  ${CLIENT.toUpperCase()} `);
  });

  test("[TC-017] script and SQL text in sign-in fields is handled safely", async () => {
    const api = await session();
    const res = await api.post("/api/auth/login", { data: { email: "' OR 1=1 --@x.test", password: "<script>alert(1)</script>" } });
    expect([401, 422]).toContain(res.status());
  });

  test("[TC-196] session cookie is HTTP-only and SameSite", async () => {
    const api = await session(CLIENT);
    const cookie = (await api.storageState()).cookies.find((c) => c.name.endsWith("tth_session"))!;
    expect(cookie.httpOnly).toBe(true);
    expect(cookie.sameSite).toBe("Lax");
  });

  test("[TC-202 TC-204] client can download and delete their data", async () => {
    const email = `delete-${Date.now()}@example.test`;
    const api = await session();
    expect((await api.post("/api/auth/signup", { data: { name: "Delete Me", email, password: "delete-me-123" } })).status()).toBe(201);
    const exported = await api.get("/api/account/export");
    expect(exported.headers()["content-disposition"]).toContain("attachment");
    expect((await exported.json()).account.email).toBe(email);
    expect((await api.delete("/api/account")).status()).toBe(200);
    expect((await api.post("/api/auth/login", { data: { email, password: "delete-me-123" } })).status()).toBe(401);
  });
});

test.describe("access control", () => {
  test("[TC-007 TC-008 TC-010] clients can't read others' trips or staff data", async () => {
    const api = await session(CLIENT);
    expect((await api.get("/api/trips/TRP-1042")).status()).toBe(200);
    expect((await api.get("/api/trips/TRP-1029")).status()).toBe(404);
    expect((await api.get("/api/enquiries")).status()).toBe(403);
    expect((await api.patch("/api/drafts/DR-87", { data: { decision: "approved", body: "x" } })).status()).toBe(403);
    const anon = await session();
    expect((await anon.get("/api/trips")).status()).toBe(401);
  });

  test("[TC-197] cross-site writes are blocked", async () => {
    const api = await session(CLIENT);
    const res = await api.post("/api/trips/TRP-1042/messages", { data: { body: "hi" }, headers: { origin: "https://evil.example" } });
    expect(res.status()).toBe(403);
  });
});

test.describe("enquiries", () => {
  test("[TC-021 TC-034] a visitor's enquiry is saved and reaches the advisor inbox", async () => {
    const res = await (await session()).post("/api/enquiries", { data: enquiry() });
    expect(res.status()).toBe(201);
    const { id } = await res.json();
    const inbox = await (await (await session(ADVISOR)).get("/api/enquiries?status=new")).json();
    expect(inbox.enquiries.map((e: { id: string }) => e.id)).toContain(id);
  });

  test("[TC-022 TC-023 TC-024] missing fields and bad dates are refused with field errors", async () => {
    const api = await session();
    const missing = await (await api.post("/api/enquiries", { data: enquiry({ destination: "", contact: { name: "", email: "x", phone: "" } }) })).json();
    expect(Object.keys(missing.fields)).toEqual(expect.arrayContaining(["destination", "contact.name", "contact.email"]));
    const backwards = await api.post("/api/enquiries", { data: enquiry({ ret: isoInDays(50) }) });
    expect((await backwards.json()).fields.ret).toMatch(/before/);
    const past = await api.post("/api/enquiries", { data: enquiry({ depart: isoInDays(-1), ret: isoInDays(5) }) });
    expect((await past.json()).fields.depart).toMatch(/past/);
  });

  test("[TC-026] traveller count: 0 and 13 refused, 12 accepted", async () => {
    const api = await session();
    const t = { givenNames: "A", surname: "B", matchesPassport: true };
    expect((await api.post("/api/enquiries", { data: enquiry({ travellers: [] }) })).status()).toBe(422);
    expect((await api.post("/api/enquiries", { data: enquiry({ travellers: Array(13).fill(t) }) })).status()).toBe(422);
    expect((await api.post("/api/enquiries", { data: enquiry({ travellers: Array(12).fill(t) }) })).status()).toBe(201);
  });

  test("[TC-027 TC-036 TC-029] macrons, hyphens, apostrophes and odd text are stored exactly", async () => {
    const names = { givenNames: "Mere-Āria", surname: "O'Connor-Tūhoe", matchesPassport: true as const };
    const res = await (await session()).post("/api/enquiries", { data: enquiry({ travellers: [names], notes: "Kia ora 🌏 مرحبا <b>bold</b>" }) });
    const { id } = await res.json();
    const { enquiry: saved } = await (await (await session(ADVISOR)).get(`/api/enquiries/${id}`)).json();
    expect(saved.travellers[0]).toMatchObject({ givenNames: "Mere-Āria", surname: "O'Connor-Tūhoe" });
    expect(saved.notes).toBe("Kia ora 🌏 مرحبا <b>bold</b>");
  });

  test("[TC-028] very long message is refused with a clear limit", async () => {
    const res = await (await session()).post("/api/enquiries", { data: enquiry({ notes: "x".repeat(5000) }) });
    expect(res.status()).toBe(422);
    expect((await res.json()).fields.notes).toMatch(/under 2000/);
  });

  test("[TC-037 TC-044] expired passport and future date of birth are refused", async () => {
    const res = await (await session()).post("/api/enquiries", {
      data: enquiry({ travellers: [{ givenNames: "A", surname: "B", matchesPassport: true, passportExpiry: isoInDays(-2), dob: isoInDays(3) }] }),
    });
    const { fields } = await res.json();
    expect(fields["travellers.0.passportExpiry"]).toMatch(/expired/);
    expect(fields["travellers.0.dob"]).toMatch(/future/);
  });

  test("[TC-033] a signed-in client's enquiry is linked to their account", async () => {
    const { id } = await (await (await session(CLIENT)).post("/api/enquiries", { data: enquiry({ contact: { name: "Aroha Ngata", email: CLIENT, phone: "" } }) })).json();
    const { enquiry: saved } = await (await (await session(ADVISOR)).get(`/api/enquiries/${id}`)).json();
    expect(saved.userId).toBe("u-aroha");
  });
});

test.describe("quotes, approvals and payments", () => {
  test("[TC-066 TC-072] zero prices and quotes with no options can't be sent", async () => {
    const api = await session(ADVISOR);
    const base = { enquiryId: "ENQ-311", title: "T", adults: 1, children: 0, intro: "" };
    const option = { label: "A", airline: "NZ", perAdult: 0, perChild: 0, terms: "t", source: "s" };
    expect((await api.post("/api/quotes", { data: { ...base, options: [option] } })).status()).toBe(422);
    expect((await api.post("/api/quotes", { data: { ...base, options: [{ ...option, perAdult: -5 }] } })).status()).toBe(422);
    expect((await api.post("/api/quotes", { data: { ...base, options: [] } })).status()).toBe(422);
  });

  test("[TC-079 TC-082] a rejected draft is never sent, and a draft is decided only once", async () => {
    const api = await session(ADVISOR);
    const before = (await (await api.get("/advisor/outbox")).text()).match(/To: /g)?.length ?? 0;
    expect((await api.patch("/api/drafts/DR-87", { data: { decision: "rejected", body: "Not right" } })).status()).toBe(200);
    expect((await api.patch("/api/drafts/DR-87", { data: { decision: "approved", body: "Not right" } })).status()).toBe(409);
    const after = (await (await api.get("/advisor/outbox")).text()).match(/To: /g)?.length ?? 0;
    expect(after).toBe(before);
  });

  test("[TC-090 TC-097 TC-087] deposit: server sets the amount and a retried click charges once", async () => {
    const api = await session(CLIENT);
    const body = { optionId: "f1", acceptTerms: true, idempotencyKey: `api-test-${Date.now()}`, amountCents: 1 };
    const first = await api.post("/api/trips/TRP-1042/deposit", { data: body });
    expect(first.status()).toBe(201);
    const paid = await first.json();
    expect(paid.amountCents).toBeGreaterThan(1); // the 1 cent sent by the browser is ignored
    const again = await api.post("/api/trips/TRP-1042/deposit", { data: body });
    expect(await again.json()).toEqual(paid);
    const other = await api.post("/api/trips/TRP-1042/deposit", { data: { ...body, idempotencyKey: `api-test-2-${Date.now()}` } });
    expect(other.status()).toBe(409);
  });

  test("[TC-063] deposit needs the terms accepted", async () => {
    const res = await (await session(CLIENT)).post("/api/trips/TRP-1042/deposit", { data: { optionId: "f1", acceptTerms: false, idempotencyKey: "terms-not-accepted" } });
    expect(res.status()).toBe(422);
  });
});

test.describe("planner and site files", () => {
  test("[TC-054 TC-055] empty and over-long planner messages are refused", async () => {
    const api = await session();
    expect((await api.post("/api/plan", { data: { messages: [{ role: "user", content: "   " }] } })).status()).toBe(422);
    expect((await api.post("/api/plan", { data: { messages: [{ role: "user", content: "x".repeat(10_000) }] } })).status()).toBe(422);
  });

  test("[TC-339 TC-340] sitemap lists public pages and robots hides private ones", async () => {
    const api = await session();
    const robots = await (await api.get("/robots.txt")).text();
    for (const p of ["/advisor", "/trips", "/account", "/api/"]) expect(robots).toContain(`Disallow: ${p}`);
    const sitemap = await (await api.get("/sitemap.xml")).text();
    expect(sitemap).toContain("/enquiry");
    expect(sitemap).not.toContain("/trips");
  });
});

test.describe("every endpoint", () => {
  // Every protected route, with a method and a body it would accept from the right person.
  const advisorOnly: [string, string, unknown?][] = [
    ["POST", "/api/ai/quote-intro", {}],
    ["POST", "/api/alerts/a-none/draft"],
    ["POST", "/api/alerts/a-none/resolve"],
    ["POST", "/api/alerts/check"],
    ["PATCH", "/api/drafts/d-none", {}],
    ["GET", "/api/enquiries"],
    ["GET", "/api/enquiries/ENQ-0000"],
    ["PATCH", "/api/enquiries/ENQ-0000", {}],
    ["PUT", "/api/faqs/booking-01", {}],
    ["GET", "/api/plan/questions"],
    ["POST", "/api/plan/questions", {}],
    ["PUT", "/api/plan/questions/pq-usa-visa", {}],
    ["POST", "/api/quotes", {}],
  ];
  const signedIn: [string, string, unknown?][] = [
    ["GET", "/api/account/export"],
    ["PATCH", "/api/account", {}],
    ["DELETE", "/api/account"],
    ["GET", "/api/trips"],
    ["GET", "/api/trips/TRP-1042"],
    ["GET", "/api/trips/TRP-1042/messages"],
    ["POST", "/api/trips/TRP-1042/messages", {}],
    ["POST", "/api/trips/TRP-1042/deposit", {}],
  ];
  const call = (api: APIRequestContext, [method, url, data]: [string, string, unknown?]) => api.fetch(url, { method, data });

  test("[TC-007 TC-008] protected endpoints refuse visitors (401) and advisor endpoints refuse clients (403)", async () => {
    const visitor = await session();
    for (const r of [...advisorOnly, ...signedIn]) expect((await call(visitor, r)).status(), `${r[0]} ${r[1]}`).toBe(401);
    const client = await session(CLIENT);
    for (const r of advisorOnly) expect((await call(client, r)).status(), `${r[0]} ${r[1]}`).toBe(403);
  });

  test("[TC-197] every write refuses a request from another site", async () => {
    const ctx = await playwrightRequest.newContext({ baseURL: BASE, extraHTTPHeaders: { origin: "https://evil.example", "x-forwarded-for": `203.0.113.${++ipCounter}` } });
    const writes = [...advisorOnly, ...signedIn, ["POST", "/api/auth/login", {}], ["POST", "/api/auth/signup", {}], ["POST", "/api/auth/logout"], ["POST", "/api/chat", {}], ["POST", "/api/plan", {}], ["POST", "/api/enquiries", {}]] as [string, string, unknown?][];
    for (const r of writes.filter(([m]) => m !== "GET")) expect((await call(ctx, r)).status(), `${r[0]} ${r[1]}`).toBe(403);
  });

  test("the maintenance job needs its secret", async () => {
    const api = await session();
    expect((await api.post("/api/cron/maintenance", { headers: { authorization: "Bearer wrong" } })).status()).toBe(401);
  });

  test("public read endpoints answer", async () => {
    const api = await session();
    expect((await api.get("/api/auth/me")).status()).toBe(200);
    expect((await (await api.get("/api/faqs")).json()).categories.length).toBeGreaterThan(0);
    expect((await (await api.get("/api/plan")).json()).starters.length).toBeGreaterThan(0);
  });
});

test.describe("planner question bank", () => {
  test("[TC-052 TC-171] a picked starter is answered from the bank, rules questions with an official link", async () => {
    const api = await session();
    const { starters } = await (await api.get("/api/plan")).json();
    const visa = starters.find((s: { id: string }) => s.id === "pq-usa-visa");
    const res = await api.post("/api/plan", { data: { messages: [{ role: "user", content: visa.question }], questionId: visa.id } });
    expect(res.status()).toBe(200);
    const reply = await res.json();
    expect(reply).toMatchObject({ mode: "bank", questionId: "pq-usa-visa", days: [] });
    expect(reply.sources[0].url).toMatch(/^https:\/\//);
    expect((await api.post("/api/plan", { data: { messages: [{ role: "user", content: "hi" }], questionId: "../etc" } })).status()).toBe(422);
  });

  test("an advisor's edit is live on the next planner message, and bad input is refused", async () => {
    const advisor = await session(ADVISOR);
    const { questions } = await (await advisor.get("/api/plan/questions")).json();
    const q = questions.find((x: { id: string }) => x.id === "pq-rarotonga-couple");
    const body = { label: q.label, question: q.question, keywords: q.keywords, text: "Edited by the e2e test.", days: q.days, estimate: q.estimate, sources: q.sources, featured: true, active: true, markReviewed: true };
    const saved = await advisor.put(`/api/plan/questions/${q.id}`, { data: body });
    expect(saved.status()).toBe(200);
    expect((await saved.json()).question).toMatchObject({ text: "Edited by the e2e test.", reviewedBy: "Priya Sharma" });

    const visitor = await session();
    expect((await (await visitor.get("/api/plan")).json()).starters.map((s: { id: string }) => s.id)).toContain(q.id);
    const reply = await (await visitor.post("/api/plan", { data: { messages: [{ role: "user", content: q.question }], questionId: q.id } })).json();
    expect(reply.text).toBe("Edited by the e2e test.");

    const bad = await advisor.put(`/api/plan/questions/${q.id}`, { data: { ...body, text: "", sources: [{ label: "x", url: "http://example.com" }] } });
    expect(bad.status()).toBe(422);
    expect(Object.keys((await bad.json()).fields)).toEqual(expect.arrayContaining(["text", "sources.0.url"]));
    expect((await advisor.put("/api/plan/questions/pq-nope", { data: body })).status()).toBe(404);
    await advisor.put(`/api/plan/questions/${q.id}`, { data: { ...body, text: q.text, featured: false } });
  });
});
