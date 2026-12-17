// Builds a visual smoke test execution report (one self-contained HTML file) from Playwright's
// JSON results.
//
//   npm run test:smoke:report        runs the smoke suite, then writes the report
//   node scripts/dev/smoke-report.mjs [results.json] [out.html] [--env "description"]
//
// Defaults: test-reports/smoke-results.json → Documents/05-Testing/Smoke-Test-Report.html
// Affected areas for each check are listed below (AREAS); keep them in step with tests/smoke.
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";

const args = process.argv.slice(2);
const flag = (name) => { const i = args.indexOf(name); return i >= 0 ? args.splice(i, 2)[1] : undefined; };
const run = args.includes("--run") && args.splice(args.indexOf("--run"), 1).length > 0;
const envNote = flag("--env") ?? process.env.SMOKE_BASE_URL ?? "Local test server (demo data)";
const [input = "test-reports/smoke-results.json", output = "Documents/05-Testing/Smoke-Test-Report.html"] = args;

// What each smoke check covers: the area, and the pages, APIs and code a failure would point to.
const AREAS = {
  "SMK-01": { area: "Platform", affects: "/api/health · database connection and migrations (src/lib/server/db) · start-up hook (src/instrumentation.ts)" },
  "SMK-02": { area: "Security", affects: "Security headers for every page (next.config.ts): CSP, framing, sniffing, referrer, HSTS" },
  "SMK-03": { area: "Platform", affects: "/robots.txt, /sitemap.xml, /icon · search engine listing and browser tabs" },
  "SMK-04": { area: "Platform", affects: "Not-found page (src/app/not-found.tsx) and correct 404 status" },
  "SMK-05": { area: "Public pages", affects: "The page named in the test, its layout, header, footer and scripts" },
  "SMK-06": { area: "Search", affects: "/search place and flight results · Photon and Wikipedia lookups (src/lib/geo.ts) · sample-fare labelling" },
  "SMK-07": { area: "Trip planner", affects: "/plan · planner question bank (plan_questions) · /api/plan" },
  "SMK-08": { area: "Trip assistant", affects: "Chat launcher and lazily loaded panel (src/components/ChatPanel.tsx) · /api/chat · help answers" },
  "SMK-09": { area: "Public APIs", affects: "/api/plan, /api/faqs, /api/chat" },
  "SMK-10": { area: "Access control", affects: "Sign-in redirects for /trips, /account, /advisor (src/proxy.ts)" },
  "SMK-11": { area: "Access control", affects: "Role checks and same-origin checks on private APIs (src/lib/server/http.ts) · cron secret" },
  "SMK-12": { area: "Client area", affects: "Sign-in, sessions, /trips · clients refused from the advisor workbench" },
  "SMK-13": { area: "Advisor workbench", affects: "/advisor dashboard, enquiries, approvals, planner questions" },
};

// --run: run the smoke suite first (failures still produce a report; the exit code says how it went).
let exitCode = 0;
if (run) {
  mkdirSync(dirname(input), { recursive: true });
  const result = spawnSync("npx playwright test --project=smoke --reporter=list,json", {
    stdio: "inherit",
    shell: true,
    env: { ...process.env, PLAYWRIGHT_JSON_OUTPUT_NAME: input },
  });
  exitCode = result.status ?? 1;
}

const report = JSON.parse(readFileSync(input, "utf8"));
const cases = [];
const walk = (suite, group) => {
  for (const s of suite.suites ?? []) walk(s, s.title.startsWith("Smoke: ") ? s.title.slice(7) : group);
  for (const spec of suite.specs ?? []) {
    for (const t of spec.tests) {
      const res = t.results.at(-1) ?? { status: "skipped", duration: 0, annotations: [] };
      const notes = [...(t.annotations ?? []), ...(res.annotations ?? [])];
      const id = /^SMK-\d+/.exec(spec.title)?.[0] ?? "—";
      const status = t.status === "skipped" ? "skipped" : res.status === "passed" ? "passed" : "failed";
      const timings = (type) => [...new Set(notes.filter((a) => a.type === type).map((a) => a.description))].map((d) => {
        const m = /^(.*) (\d+) ms$/.exec(d);
        return m ? { page: m[1], ms: Number(m[2]) } : undefined;
      }).filter(Boolean);
      const content = timings("content time");
      const loads = timings("load time").map((l) => ({ ...l, content: content.find((c) => c.page === l.page)?.ms }));
      cases.push({
        id,
        title: spec.title.replace(/^SMK-\d+\s*/, ""),
        group,
        status,
        ms: res.duration,
        loads,
        version: notes.find((a) => a.type === "version")?.description,
        skipReason: notes.find((a) => a.type === "skip")?.description,
        error: res.error?.message ? res.error.message.replace(/\u001b\[[0-9;]*m/g, "").split("\n")[0].slice(0, 240) : undefined,
        ...(AREAS[id] ?? { area: group, affects: "" }),
      });
    }
  }
};
walk(report, "");

const total = cases.length;
const count = (s) => cases.filter((c) => c.status === s).length;
const passed = count("passed"), failed = count("failed"), skipped = count("skipped");
const seconds = (report.stats?.duration ?? cases.reduce((n, c) => n + c.ms, 0)) / 1000;
const started = report.stats?.startTime ? new Date(report.stats.startTime) : new Date();
const version = cases.find((c) => c.version)?.version ?? "unknown";
const verdict = failed ? "Not ready: fix the failed checks before release" : skipped ? "Passed, with skipped checks to cover" : "Ready: every smoke check passed";
const nzTime = started.toLocaleString("en-NZ", { timeZone: "Pacific/Auckland", dateStyle: "short", timeStyle: "short" });

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const secs = (ms) => (ms >= 1000 ? `${(ms / 1000).toFixed(1)} s` : `${Math.round(ms)} ms`);
const STATUS = { passed: ["✓", "Passed"], failed: ["✕", "Failed"], skipped: ["–", "Skipped"] };

// ---------- Chart 1: results by area (stacked horizontal bars, status colours with labels) ----------
const areas = [...new Set(cases.map((c) => c.area))];
const byArea = areas.map((a) => ({ area: a, passed: 0, failed: 0, skipped: 0, ...Object.fromEntries(["passed", "failed", "skipped"].map((s) => [s, cases.filter((c) => c.area === a && c.status === s).length])) }));
const maxArea = Math.max(...byArea.map((a) => a.passed + a.failed + a.skipped));
function areaChart() {
  const rowH = 30, labelW = 170, plotW = 560, top = 8;
  const h = top + byArea.length * rowH + 24;
  const x = (n) => (n / maxArea) * plotW;
  const rows = byArea.map((a, i) => {
    const y = top + i * rowH;
    let at = labelW;
    const segs = ["passed", "failed", "skipped"].filter((s) => a[s]).map((s) => {
      const w = Math.max(x(a[s]) - 2, 2);
      const seg = `<rect class="bar ${s}" x="${at}" y="${y + 6}" width="${w}" height="16" rx="4" data-tip="${esc(a.area)}: ${a[s]} ${STATUS[s][1].toLowerCase()}"></rect>`;
      at += x(a[s]);
      return seg;
    }).join("");
    const label = [a.passed && `${a.passed} passed`, a.failed && `${a.failed} failed`, a.skipped && `${a.skipped} skipped`].filter(Boolean).join(", ");
    return `<text class="axis-label" x="${labelW - 10}" y="${y + 18}" text-anchor="end">${esc(a.area)}</text>${segs}<text class="value" x="${at + 6}" y="${y + 18}">${label}</text>`;
  }).join("");
  const ticks = [...Array(maxArea + 1).keys()].map((n) => `<line class="grid" x1="${labelW + x(n)}" x2="${labelW + x(n)}" y1="${top}" y2="${h - 22}"></line><text class="tick" x="${labelW + x(n)}" y="${h - 6}" text-anchor="middle">${n}</text>`).join("");
  return `<svg viewBox="0 0 ${labelW + plotW + 130} ${h}" role="img" aria-label="Checks by area: ${byArea.map((a) => `${a.area} ${a.passed} passed, ${a.failed} failed, ${a.skipped} skipped`).join("; ")}">${ticks}${rows}</svg>`;
}

// ---------- Chart 2: duration of each check (single series, horizontal bars) ----------
function durationChart() {
  const rowH = 24, labelW = 380, plotW = 420, top = 6;
  const h = top + cases.length * rowH + 24;
  const max = Math.max(...cases.map((c) => c.ms), 1000);
  const step = max > 6000 ? 2000 : 1000;
  const x = (ms) => (ms / (Math.ceil(max / step) * step)) * plotW;
  const ticks = [...Array(Math.ceil(max / step) + 1).keys()].map((i) => `<line class="grid" x1="${labelW + x(i * step)}" x2="${labelW + x(i * step)}" y1="${top}" y2="${h - 22}"></line><text class="tick" x="${labelW + x(i * step)}" y="${h - 6}" text-anchor="middle">${i * step / 1000} s</text>`).join("");
  const slowest = [...cases].sort((a, b) => b.ms - a.ms).slice(0, 3).map((c) => c);
  const bars = cases.map((c, i) => {
    const y = top + i * rowH;
    const name = `${c.id} ${c.title}`;
    const short = name.length > 58 ? `${name.slice(0, 57)}…` : name;
    const w = Math.max(x(c.ms), 3);
    return `<text class="axis-label" x="${labelW - 10}" y="${y + 15}" text-anchor="end">${esc(short)}</text>` +
      `<rect class="bar series ${c.status}-mark" x="${labelW}" y="${y + 5}" width="${w}" height="12" rx="4" data-tip="${esc(name)}: ${secs(c.ms)} (${STATUS[c.status][1].toLowerCase()})"></rect>` +
      (slowest.includes(c) ? `<text class="value" x="${labelW + w + 6}" y="${y + 15}">${secs(c.ms)}</text>` : "");
  }).join("");
  return `<svg viewBox="0 0 ${labelW + plotW + 70} ${h}" role="img" aria-label="Duration of each check; slowest: ${slowest.map((c) => `${c.id} ${secs(c.ms)}`).join(", ")}">${ticks}${bars}</svg>`;
}

// ---------- Chart 3: when each page showed its content, and when it finished loading ----------
// Two measures per page (grouped bars): main content shown (Largest Contentful Paint) and fully
// loaded (the browser's load event, which also waits for sections streamed in later). Content
// times are labelled; both are in the table view under the chart.
const loads = [];
for (const c of cases) for (const l of c.loads) if (!loads.some((x) => x.page === l.page)) loads.push(l);
function loadChart() {
  if (!loads.length) return "<p class='muted'>No page timings in this run.</p>";
  const rowH = 30, labelW = 330, plotW = 470, top = 6, barH = 10;
  const h = top + loads.length * rowH + 24;
  const max = Math.max(...loads.map((l) => l.ms), 1000);
  const step = max > 4000 ? 1000 : 500;
  const ceil = Math.ceil(max / step) * step;
  const x = (ms) => (ms / ceil) * plotW;
  const ticks = [...Array(ceil / step + 1).keys()].map((i) => `<line class="grid" x1="${labelW + x(i * step)}" x2="${labelW + x(i * step)}" y1="${top}" y2="${h - 22}"></line><text class="tick" x="${labelW + x(i * step)}" y="${h - 6}" text-anchor="middle">${(i * step / 1000).toFixed(1)} s</text>`).join("");
  const bars = loads.map((l, i) => {
    const y = top + i * rowH;
    const page = l.page.length > 50 ? `${l.page.slice(0, 49)}…` : l.page;
    const cw = l.content !== undefined ? Math.max(x(l.content), 3) : 0;
    const content = l.content !== undefined
      ? `<rect class="bar series" x="${labelW}" y="${y + 4}" width="${cw}" height="${barH}" rx="4" data-tip="${esc(l.page)}: main content shown at ${secs(l.content)}"></rect><text class="value" x="${labelW + cw + 6}" y="${y + 12}">${secs(l.content)}</text>`
      : "";
    const full = `<rect class="bar series-2" x="${labelW}" y="${y + 6 + barH}" width="${Math.max(x(l.ms), 3)}" height="${barH}" rx="4" data-tip="${esc(l.page)}: fully loaded at ${secs(l.ms)}"></rect>`;
    return `<text class="axis-label mono" x="${labelW - 10}" y="${y + 17}" text-anchor="end">${esc(page)}</text>${content}${full}`;
  }).join("");
  const summary = loads.map((l) => `${l.page}: content ${l.content !== undefined ? secs(l.content) : "not measured"}, fully loaded ${secs(l.ms)}`).join("; ");
  const table = `<details class="table-view"><summary>Show page timings as a table</summary><table><thead><tr><th>Page</th><th style="text-align:right">Main content shown</th><th style="text-align:right">Fully loaded</th></tr></thead><tbody>${loads.map((l) => `<tr><td class="mono-cell">${esc(l.page)}</td><td class="num">${l.content !== undefined ? secs(l.content) : "—"}</td><td class="num">${secs(l.ms)}</td></tr>`).join("")}</tbody></table></details>`;
  return `<svg viewBox="0 0 ${labelW + plotW + 70} ${h}" role="img" aria-label="Page timings. ${esc(summary)}">${ticks}${bars}</svg>${table}`;
}

const tile = (label, value, cls = "") => `<div class="tile ${cls}"><div class="tile-value">${value}</div><div class="tile-label">${label}</div></div>`;
const statusCell = (s) => `<span class="status ${s}"><span aria-hidden="true">${STATUS[s][0]}</span> ${STATUS[s][1]}</span>`;

const html = `<!DOCTYPE html>
<html lang="en-NZ">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Smoke Test Execution Report · TS Trip Hub ${esc(version)}</title>
<style>
.viz-root {
  color-scheme: light;
  --surface-0: #f6f4f2; --surface-1: #ffffff; --line: #e4e0dc; --grid: #ece8e4;
  --text-primary: #191919; --text-secondary: #666666;
  --series-1: #257de0; --series-2: #f47230;
  --good: #0aac23; --good-text: #006c10; --critical: #dc3c3d; --critical-text: #b42324; --skipped: #9c9c9c;
}
@media (prefers-color-scheme: dark) {
  :root:where(:not([data-theme="light"])) .viz-root {
    color-scheme: dark;
    --surface-0: #111111; --surface-1: #191919; --line: #333333; --grid: #2a2a2a;
    --text-primary: #efefef; --text-secondary: #9c9c9c;
    --series-1: #338ced; --series-2: #e76624;
    --good-text: #3ecf55; --critical-text: #f07c7d; --skipped: #777777;
  }
}
* { box-sizing: border-box; }
body { margin: 0; font: 15px/1.5 system-ui, -apple-system, "Segoe UI", sans-serif; }
.viz-root { background: var(--surface-0); color: var(--text-primary); min-height: 100vh; padding: 32px 20px 48px; }
main { max-width: 1040px; margin: 0 auto; }
h1 { font-size: 26px; margin: 0 0 4px; }
h2 { font-size: 17px; margin: 0 0 4px; }
.muted, .sub { color: var(--text-secondary); }
.sub { margin: 0 0 20px; font-size: 14px; }
.verdict { display: inline-flex; gap: 8px; align-items: center; font-weight: 600; padding: 8px 14px; border-radius: 999px; background: var(--surface-1); border: 1px solid var(--line); margin-bottom: 20px; }
.verdict .dot { width: 10px; height: 10px; border-radius: 50%; background: ${failed ? "var(--critical)" : "var(--good)"}; }
.tiles { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; margin-bottom: 20px; }
.tile, .card { background: var(--surface-1); border: 1px solid var(--line); border-radius: 12px; }
.tile { padding: 14px 16px; }
.tile-value { font-size: 28px; font-weight: 700; font-variant-numeric: tabular-nums; }
.tile-label { color: var(--text-secondary); font-size: 13px; }
.tile.good .tile-value { color: var(--good-text); }
.tile.bad .tile-value { color: var(--critical-text); }
.grid2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(420px, 1fr)); gap: 16px; margin-bottom: 16px; }
.card { padding: 18px; margin-bottom: 16px; overflow-x: auto; }
.card p.note { margin: 0 0 12px; font-size: 13px; color: var(--text-secondary); }
svg { width: 100%; height: auto; display: block; font-size: 12px; }
svg .grid { stroke: var(--grid); stroke-width: 1; }
svg .tick, svg .value { fill: var(--text-secondary); font-variant-numeric: tabular-nums; }
svg .axis-label { fill: var(--text-primary); }
svg .mono { font-family: ui-monospace, Consolas, monospace; font-size: 11px; }
svg .bar { stroke: var(--surface-1); stroke-width: 2; paint-order: stroke; }
svg .bar.passed { fill: var(--good); }
svg .bar.failed, svg .failed-mark { fill: var(--critical); }
svg .bar.skipped, svg .skipped-mark { fill: var(--skipped); }
svg .series { fill: var(--series-1); }
svg .series-2 { fill: var(--series-2); }
.table-view { margin-top: 10px; font-size: 13px; }
.table-view summary { cursor: pointer; color: var(--text-secondary); }
.mono-cell { font-family: ui-monospace, Consolas, monospace; font-size: 12px; word-break: break-all; }
svg .bar:hover { opacity: .8; }
.legend { display: flex; gap: 14px; font-size: 13px; color: var(--text-secondary); margin: 0 0 8px; flex-wrap: wrap; }
.legend i { display: inline-block; width: 10px; height: 10px; border-radius: 3px; margin-right: 5px; vertical-align: -1px; }
table { width: 100%; border-collapse: collapse; font-size: 13.5px; }
th, td { text-align: left; padding: 9px 10px; border-bottom: 1px solid var(--line); vertical-align: top; }
th { font-size: 12px; text-transform: uppercase; letter-spacing: .04em; color: var(--text-secondary); font-weight: 600; }
td.num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
td.id { font-weight: 600; white-space: nowrap; }
.status { font-weight: 600; white-space: nowrap; }
.status.passed { color: var(--good-text); }
.status.failed { color: var(--critical-text); }
.status.skipped { color: var(--text-secondary); }
.error { color: var(--critical-text); font-size: 12.5px; margin-top: 4px; }
.pill { display: inline-block; padding: 1px 8px; border-radius: 999px; border: 1px solid var(--line); font-size: 12px; white-space: nowrap; }
#tip { position: fixed; pointer-events: none; background: var(--text-primary); color: var(--surface-1); padding: 6px 9px; border-radius: 6px; font-size: 12.5px; opacity: 0; transition: opacity .08s; max-width: 320px; z-index: 10; }
footer { color: var(--text-secondary); font-size: 12.5px; margin-top: 24px; }
</style>
</head>
<body>
<div class="viz-root">
<main>
  <h1>Smoke Test Execution Report</h1>
  <p class="sub">TS Trip Hub · release <strong>${esc(version)}</strong> · ${esc(nzTime)} NZ time · ${esc(envNote)}</p>
  <div class="verdict"><span class="dot" aria-hidden="true"></span>${esc(verdict)}</div>

  <section class="tiles" aria-label="Summary">
    ${tile("Checks run", total)}
    ${tile(`${STATUS.passed[0]} Passed`, passed, "good")}
    ${tile(`${STATUS.failed[0]} Failed`, failed, failed ? "bad" : "")}
    ${tile(`${STATUS.skipped[0]} Skipped`, skipped)}
    ${tile("Pass rate", `${total ? Math.round((passed / total) * 100) : 0}%`, failed ? "bad" : "good")}
    ${tile("Run time", `${seconds.toFixed(1)} s`)}
  </section>

  <section class="card">
      <h2>Results by area</h2>
      <p class="note">How many checks ran for each part of the site, and how they ended.</p>
      <div class="legend"><span><i style="background:var(--good)"></i>✓ Passed</span><span><i style="background:var(--critical)"></i>✕ Failed</span><span><i style="background:var(--skipped)"></i>– Skipped</span></div>
      ${areaChart()}
    </section>
    <section class="card">
      <h2>Page speed</h2>
      <p class="note">When each page showed its main content, and when it finished loading. Slower extras (such as nearby sights on search) stream in after the content, so the second bar can be longer.</p>
      <div class="legend"><span><i style="background:var(--series-1)"></i>Main content shown (LCP)</span><span><i style="background:var(--series-2)"></i>Fully loaded</span></div>
      ${loadChart()}
    </section>

  <section class="card">
    <h2>Time taken by each check</h2>
    <p class="note">Longer bars took longer; the three slowest are labelled. Hover a bar for its exact time.</p>
    ${durationChart()}
  </section>

  <section class="card">
    <h2>Executed test cases</h2>
    <p class="note">Every check in this run, the area it covers, and what a failure would affect.</p>
    <table>
      <thead><tr><th>ID</th><th>Test case</th><th>Area</th><th>Affected areas if it fails</th><th>Result</th><th style="text-align:right">Time</th></tr></thead>
      <tbody>
        ${cases.map((c) => `<tr><td class="id">${esc(c.id)}</td><td>${esc(c.title)}${c.error ? `<div class="error">${esc(c.error)}</div>` : ""}${c.skipReason ? `<div class="muted">${esc(c.skipReason)}</div>` : ""}</td><td><span class="pill">${esc(c.area)}</span></td><td class="muted">${esc(c.affects)}</td><td>${statusCell(c.status)}</td><td class="num">${secs(c.ms)}</td></tr>`).join("\n        ")}
      </tbody>
    </table>
  </section>

  <footer>Generated by <code>npm run test:smoke:report</code> from <code>${esc(input)}</code>. The smoke suite is read-only: it creates no enquiries, accounts, payments or emails. Details and issues: Smoke-Test-Execution-Report.md.</footer>
</main>
<div id="tip" role="tooltip"></div>
</div>
<script>
  // Hover and focus tooltips for chart marks.
  const tip = document.getElementById("tip");
  for (const el of document.querySelectorAll("[data-tip]")) {
    el.setAttribute("tabindex", "0");
    const show = (x, y) => { tip.textContent = el.dataset.tip; tip.style.left = (x + 12) + "px"; tip.style.top = (y + 12) + "px"; tip.style.opacity = 1; };
    el.addEventListener("mousemove", (e) => show(e.clientX, e.clientY));
    el.addEventListener("focus", () => { const r = el.getBoundingClientRect(); show(r.right, r.top); });
    el.addEventListener("mouseleave", () => (tip.style.opacity = 0));
    el.addEventListener("blur", () => (tip.style.opacity = 0));
  }
</script>
</body>
</html>
`;

mkdirSync(dirname(output), { recursive: true });
writeFileSync(output, html);
process.exitCode = exitCode || (failed ? 1 : 0);
console.log(`${passed}/${total} passed, ${failed} failed, ${skipped} skipped. Report written to ${output}`);
