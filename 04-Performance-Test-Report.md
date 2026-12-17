# Performance Test Report

| | |
|---|---|
| Version | 1.0 · 10/12/2026 |
| Requirement | NFR-06 (thresholds set after a baseline) |
| Tool | `npm run perf` (`scripts/dev/perf-check.mjs`): Playwright on a production build, phone-sized window (390×844), throttled to about Slow 4G (1.6 Mbps, 150 ms latency) and a 4× slower CPU, similar to Lighthouse's mobile test |
| Targets | Largest Contentful Paint (LCP) under 2.5 s; layout shift (CLS) under 0.1 |

## 1. Results (latest build, two runs)

| Page | LCP run 1 | LCP run 2 | CLS | Blocking time | JS | Images |
|---|---|---|---|---|---|---|
| Home | 2.72 s | 2.49 s | 0.001 | 615–784 ms | 158 KB | 119 KB |
| Overseas | 1.50 s | 1.45 s | 0 | 649–729 ms | 158 KB | 91 KB |
| Plan a trip | 1.34 s | 1.32 s | 0 | 448–724 ms | 152 KB | 0 |
| Get a quote | 1.39 s | 1.48 s | 0 | 797–962 ms | 185 KB | 0 |
| Search (Rarotonga) | 5.18 s* | 1.91 s | 0 | 883–1031 ms | 158 KB | 43 KB |

\* First request after a restart: the page waits for Wikipedia and the place search before it can render; later requests are served from the server's cache.

## 2. Before and after the optimisation work

| Page | LCP at baseline | LCP now | Images before → after |
|---|---|---|---|
| Home | 3.9 s | 2.5–2.7 s | 537 KB → 119 KB |
| Search | 6.8 s | 1.9 s (cached) | 395 KB → 43 KB |
| Other pages | 1.4–1.6 s | 1.3–1.5 s | — |

Changes made:
- Remote photos resized per screen and served as AVIF or WebP, cached for 30 days.
- Hero photo stored locally at quality 60 with a blurred placeholder, fetched first.
- Search page's main photo fetched first instead of lazily.
- Trip assistant's chat panel loaded on first open: home JavaScript 165 KB → 158 KB.

## 3. Assessment

- **CLS** is effectively zero everywhere: no layout jumps.
- **Home** sits on the 2.5 s line on a slow phone. The photo arrives by about 1.6 s; the remaining time is script work on a 4× slower processor (0.6–0.8 s blocking).
- **Search** is fine once warm; the cold first request depends on third-party services.
- Pages that read the database now render per request; server response stayed small (pages are 8–23 KB of HTML).

## 4. Recommendations

| # | Action | Expected effect |
|---|---|---|
| P1b | **Done in 0.1.0-rc6 (I-06)**: typed places we don't hold ask Open-Meteo too after 1.2 s if Photon is slow | First-visit heading for such places: 6.3 s (Wanaka, rc3) → 0.7–2.4 s (Ohakune, Twizel, Kaikohe, Greymouth, rc6) |
| P1 | ~~Pre-warm the search cache for featured destinations on start-up, and cap the wait for Wikipedia~~ **Done in 0.1.0-rc3 (D-19)**: also local place lookup and streamed nearby sights | Search content on a cold cache: about 7 s → 1.1–1.6 s for known places |
| P2 | Check which client components on the home page could render on the server (search tabs, header menu) | Less JavaScript and blocking time |
| P3 | Subset the Inter font to the characters used | About half of the 130 KB of fonts |
| P4 | Re-measure on the real host with a CDN and HTTP/2 or HTTP/3, then set the NFR-06 thresholds | Real-world numbers |
| P5 | Load test with k6 before school holidays (NFR-06) | Capacity figure for one server |

Earlier detail: [docs/PERFORMANCE.md](../../docs/PERFORMANCE.md).
