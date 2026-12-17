// Page-speed check, similar to Lighthouse's mobile run: a phone-sized window on a throttled
// network (about Slow 4G) and a 4x slower CPU. Reports Largest Contentful Paint, layout shift,
// long tasks and download sizes. Run against a production build, e.g.:
//   npm run build && npm start      then      node scripts/perf-check.mjs http://localhost:3000
import { chromium } from "@playwright/test";

const base = process.argv[2] ?? "http://localhost:3000";
const pages = (process.argv[3] ?? "/,/overseas,/plan,/enquiry,/search?q=Rarotonga").split(",");

const browser = await chromium.launch({ channel: process.env.CI ? undefined : "msedge" });
const rows = [];
for (const path of pages) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 });
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await page.addInitScript(() => {
    const w = window;
    w.__perf = { lcp: 0, cls: 0, longTasks: 0, tbt: 0 };
    new PerformanceObserver((l) => { for (const e of l.getEntries()) w.__perf.lcp = e.startTime; }).observe({ type: "largest-contentful-paint", buffered: true });
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) w.__perf.cls += e.value; }).observe({ type: "layout-shift", buffered: true });
    new PerformanceObserver((l) => { for (const e of l.getEntries()) { w.__perf.longTasks++; w.__perf.tbt += Math.max(0, e.duration - 50); } }).observe({ type: "longtask", buffered: true });
  });
  await page.goto(base + path, { waitUntil: "load", timeout: 120_000 });
  await page.waitForTimeout(3000);
  const m = await page.evaluate(() => {
    const res = performance.getEntriesByType("resource");
    const kb = (f) => Math.round(res.filter(f).reduce((a, r) => a + (r.transferSize || 0), 0) / 1024);
    const nav = performance.getEntriesByType("navigation")[0];
    return { ...window.__perf, js: kb((r) => r.name.endsWith(".js")), css: kb((r) => r.name.endsWith(".css")), img: kb((r) => r.initiatorType === "img"), html: Math.round(nav.transferSize / 1024), requests: res.length + 1 };
  });
  rows.push({ page: path, "LCP s": (m.lcp / 1000).toFixed(2), CLS: m.cls.toFixed(3), "blocking ms": Math.round(m.tbt), "HTML KB": m.html, "JS KB": m.js, "CSS KB": m.css, "img KB": m.img, requests: m.requests });
  await context.close();
}
await browser.close();
console.table(rows);
const slow = rows.filter((r) => Number(r["LCP s"]) > 2.5 || Number(r.CLS) > 0.1);
console.log(slow.length ? `Over the targets (LCP 2.5 s, CLS 0.1): ${slow.map((r) => r.page).join(", ")}` : "All pages meet LCP under 2.5 s and CLS under 0.1.");
