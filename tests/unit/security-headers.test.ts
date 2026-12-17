import { describe, expect, it } from "vitest";
import { contentSecurityPolicy, httpsHeaders } from "@/lib/security-headers";

// D-21: HSTS was decided when the image was built, so images built without SITE_URL never sent it.
describe("security headers", () => {
  it("adds HSTS and the full policy with upgrade-insecure-requests for an https site", () => {
    const h = httpsHeaders("https://triphub.example");
    expect(h["Strict-Transport-Security"]).toMatch(/^max-age=63072000; includeSubDomains/);
    // The proxy's header replaces next.config's, so it must still carry every main directive.
    expect(h["Content-Security-Policy"]).toContain("frame-ancestors 'none'");
    expect(h["Content-Security-Policy"]).toContain("object-src 'none'");
    expect(h["Content-Security-Policy"]).toMatch(/upgrade-insecure-requests$/);
    expect(h["Content-Security-Policy"]).not.toContain("unsafe-eval");
  });

  it("adds nothing for http or a missing SITE_URL", () => {
    expect(httpsHeaders("http://localhost:3000")).toEqual({});
    expect(httpsHeaders(undefined)).toEqual({});
  });

  it("allows eval and the reload socket only in development", () => {
    expect(contentSecurityPolicy({ dev: true })).toContain("'unsafe-eval'");
    expect(contentSecurityPolicy({ dev: true })).toContain("ws:");
    expect(contentSecurityPolicy()).not.toMatch(/unsafe-eval|ws:|upgrade-insecure/);
  });
});
