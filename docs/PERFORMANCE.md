# Page speed

Measured 10/12/2026 on a production build with `npm run perf` (`scripts/dev/perf-check.mjs`): a phone-sized window, throttled to about Slow 4G (1.6 Mbps, 150 ms latency) with a 4x slower CPU, like Lighthouse's mobile test. Targets: Largest Contentful Paint (LCP) under 2.5 s, layout shift (CLS) under 0.1.

| Page | LCP before | LCP after | CLS | Images before → after |
|---|---|---|---|---|
| Home | 3.9 s | 2.5–3.0 s | 0.001 | 537 KB → 119 KB |
| Overseas | 1.5 s | 1.6 s | 0 | 230 KB → 91 KB |
| Plan | 1.4 s | 1.4 s | 0 | none |
| Get a quote | 1.6 s | 1.6 s | 0 | none |
| Search (Rarotonga) | 6.8 s | 1.9–2.5 s | 0 | 395 KB → 43 KB |

Server response is 10–160 ms; pages are 7–23 KB compressed.

## What changed

- Remote photos (Wikimedia, Unsplash) go through the Next.js image optimiser: resized for each screen, served as AVIF or WebP, cached for 30 days.
- The hero photo is stored locally (`public/hero-lake-tekapo.jpg`) at quality 60, loads first (`fetchPriority="high"`) with a blurred placeholder.
- The search page's main photo loads first instead of lazily.

## Still to improve

- **Home is borderline on slow phones.** The photo arrives by about 1.6 s, but about 160 KB of JavaScript keeps the processor busy (0.7–1 s of blocking time at 4x CPU), which delays painting. Next step: load the trip assistant widget only when it's opened, and check which other client components could render on the server.
- Inter is loaded in two subsets (Latin and Latin Extended, needed for macrons): about 130 KB. A self-hosted subset with only the characters we use would roughly halve that.
- Re-run on the real host and domain: a CDN and HTTP/2 or HTTP/3 will change these numbers.
