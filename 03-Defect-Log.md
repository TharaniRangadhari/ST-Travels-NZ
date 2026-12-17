# Defect Log

| | |
|---|---|
| Version | 1.0 · 10/12/2026 |
| Severity | **Critical** blocks release or exposes data · **High** wrong money, security or a broken journey · **Medium** wrong behaviour with a workaround · **Low** cosmetic or minor |

All defects below were found by testing during the build and are **closed**. Each has a regression test.

| ID | Severity | Area | Defect | Cause | Fix | Regression test |
|---|---|---|---|---|---|---|
| D-01 | High | Security | Rate limits could be bypassed by sending a made-up `X-Real-IP` header on each request | Forwarding headers always trusted | Trust `X-Forwarded-For` only when `TRUST_PROXY=1` behind our own proxy | `unit/security.test.ts` (client address), `e2e/zz-rate-limits.spec.ts` |
| D-02 | Medium | Enquiry form | A traveller field error from the server was never shown against the right field | Field-matching pattern lost its backslashes when written through a shell | Corrected the pattern in `src/app/enquiry/page.tsx` | `e2e/api.spec.ts` (TC-037, TC-044), `automation/specs/enquiry.spec.ts` |
| D-03 | Medium | Validation | An expired passport was accepted | No server check against today's NZ date | 422 "This passport has expired…" | `e2e/api.spec.ts` (TC-037) |
| D-04 | Medium | Validation | A date of birth in the future was accepted | No server check | 422 "The date of birth is in the future." | `e2e/api.spec.ts` (TC-044) |
| D-05 | High | Quotes | A quote option with a $0 adult price could be sent | Schema allowed 0 | `perAdult` must be greater than 0 | `e2e/api.spec.ts` (TC-066) |
| D-06 | High | Trip page | Trip page crashed for clients | Database rows (null prototype) passed straight to client components | Rows copied into plain objects in the database helpers | `e2e/journeys.spec.ts` |
| D-07 | Medium | Errors | Unknown and forbidden pages returned HTTP 200 instead of 404 and 403 | `loading.tsx` streaming started the response before the check | Removed those loading files | `e2e/public.spec.ts` (TC-275), `automation/specs/client-trips.spec.ts` |
| D-08 | Medium | Build | Production build failed without an encryption key | The start-up check also ran during the build | Check skipped in the build phase only | CI build |
| D-09 | Medium | Accessibility | Text-field borders 1.2:1 and focus ring too faint (WCAG asks 3:1) | Light border colours | New `field` colour (3.3:1); focus ring in brand-600 (4.8:1) | `e2e` and `automation` axe checks |
| D-10 | Low | Accessibility | Assistant launcher's accessible name didn't match its visible label | aria-label "Open chat" vs "Ask about your trip" | Name starts with the visible text; emoji hidden | `e2e/public.spec.ts` axe checks |
| D-11 | Low | Formatting | "time ago" said "2 hours" for 1 h 31 min | Rounding instead of flooring | `Math.floor` | `unit/format.test.ts` |
| D-12 | Low | Config | HTTPS-only headers broke a local production test over http | Applied for every production run | Only when `SITE_URL` is https | Manual production run |
| D-13 | Low | Framework | Images used `priority`, deprecated in Next.js 16 | Older API | `loading="eager"` + `fetchPriority="high"` | Build has no warning |
| D-14 | Medium | Planner | With AI off, every question got the Gold Coast sample plan | Built-in samples had a catch-all default | Question bank answers matching questions; otherwise the planner says so and offers bank questions | `unit/plan-questions.test.ts` (TC-057), `automation/specs/planner.spec.ts` |
| D-15 | Low | Accessibility | Planner questions marked "Not in use" failed contrast | Entries drawn at 70% opacity | Dashed border and tinted background instead of fading | `automation/specs/advisor-question-bank.spec.ts` (TC-195) |
| D-16 | Medium | Test tooling | Several test regular expressions silently broke (e.g. `/^https:///`) | Backslashes dropped by shell heredocs | Fixed with an editor; rule added to the [Coding Standards](../04-Implementation/01-Coding-Standards.md) | Suites now fail correctly |
| D-17 | Medium | Test tooling | Unit test TC-170 timed out (5 s) on a slow day | It called the live Photon place-search service | Network stubbed in the test; unit tests never use the internet | `unit/kb.test.ts` (TC-170) |
| D-18 | Medium | Build | Production build failed after moving code into `src/`: hero photo not found | Image imported through `@/public/…`; TypeScript doesn't check image imports, so only the build caught it | New `@public/` alias | Standalone production build; smoke SMK-05 |
| D-19 | Medium | Search | Place pages showed nothing for 5–7 s on an empty cache; the home page's Kaikōura card test failed every time (issue I-01) | Every lookup (find the place, Wikipedia summary, nearby sights) ran in a row before the page rendered, and the outside place service was slow | Home cards carry coordinates (migration 4); known names answered from our tables; Wikipedia summary capped at 1.5 s; nearby sights streamed in; shared in-flight requests; start-up warm-up | `unit/geo.test.ts` (I-01 block), `unit/plan-questions.test.ts` (known places), `automation/specs/home.spec.ts`, smoke SMK-06 |
| D-20 | Low | Operations | A visitor leaving a place page while "nearby sights" was still streaming was logged as `Render failed` (found in the automation round after D-19) | The render error hook treated React's "destination stream errored / closed early" abort as a server error | `isClientDisconnect()` in `src/lib/server/log.ts`; such cases are logged at debug level only | `unit/log.test.ts`; automation `home.spec.ts` repeated 3×; production build: three requests cut off mid-stream, log clean |
| D-21 | Medium | Security | Production images never sent HSTS or `upgrade-insecure-requests`, even with an https `SITE_URL` (found while closing I-05) | The headers were chosen in `next.config.ts`, which Next.js fixes at build time; the Docker build has no `SITE_URL` | HSTS and the https policy are added by `src/proxy.ts` at request time from the runtime `SITE_URL` | `unit/security-headers.test.ts`; smoke SMK-02 over local https |
| D-22 | High (caught before release) | Security | First fix for D-21 sent a CSP of only `upgrade-insecure-requests`, replacing the main policy | A header set in the proxy replaces the config's header of the same name | Shared `contentSecurityPolicy()`; the proxy sends the whole policy plus the directive | Smoke SMK-02 over https (failed, then passed); `unit/security-headers.test.ts` |
| D-23 | Medium | AI planner | "What are the visa rules for Japan?" was answered with the USA visa answer and a US Department of State link (found while recording the demo video) | Typed messages were matched to the question bank by shared words only; the Japan question shares 2 of 3 words with the USA one | Each answer's countries (from its question and keywords, via `countriesIn()` in `repo/catalog.ts`) must include one the traveller named; general answers name none and still match | `unit/plan-questions.test.ts` (D-23 block: Japan, Canada, aliases, a swap test over every place answer); live check on the production build |

## Summary

| Severity | Found | Open |
|---|---|---|
| Critical | 0 | 0 |
| High | 4 | 0 |
| Medium | 13 | 0 |
| Low | 6 | 0 |
