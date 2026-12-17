import { expect, request as playwrightRequest, test } from "@playwright/test";

// Runs last (file order): it uses up the sign-in limit for this machine's IP address.
test("[TC-199 TC-006] repeated failed sign-ins are slowed down", async () => {
  const base = `http://localhost:${process.env.E2E_PORT ?? 3100}`;
  const api = await playwrightRequest.newContext({ baseURL: base, extraHTTPHeaders: { origin: base, "x-forwarded-for": "198.51.100.7" } });
  const statuses: number[] = [];
  for (let i = 0; i < 10; i++) statuses.push((await api.post("/api/auth/login", { data: { email: "limit@example.test", password: "wrong-pass-1" } })).status());
  expect(statuses.slice(0, 8).every((s) => s === 401)).toBe(true);
  const blocked = await api.post("/api/auth/login", { data: { email: "limit@example.test", password: "wrong-pass-1" } });
  expect(blocked.status()).toBe(429);
  expect(Number(blocked.headers()["retry-after"])).toBeGreaterThan(0);
});
