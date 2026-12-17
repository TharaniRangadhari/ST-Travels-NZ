# Test Summary Report

| | |
|---|---|
| Release | 0.1.0-rc3 (production-readiness restructure + fix for I-01) |
| Date | 10/12/2026 (NZ) |
| Plan | [Test Strategy and Plan](01-Test-Strategy-and-Plan.md) |
| Overall | **194 of 194 automated checks passed (100%)** |

## 1. Results by suite

| Suite | Where it ran | Total | Passed | Failed | Pass rate |
|---|---|---|---|---|---|
| Type check | Local | — | Clean | — | — |
| Unit (Vitest) | Local, temporary database per file | 59 | 59 | 0 | 100% |
| E2E: API, journeys, keyboard, accessibility | Local test server (development mode, port 3100) | 61 | 61 | 0 | 100% |
| UI automation (page objects) | Same server | 36 | 36 | 0 | 100% |
| Smoke, in the full run | Same server | 19 | 19 | 0 | 100% |
| Smoke, against release candidate 0.1.0-rc3 | Standalone production build, port 3200, empty cache | 19 | 19 | 0 | 100% |
| **Total (excluding type check)** | | **194** | **194** | **0** | **100%** |

Full Playwright run: 116 tests in 5 min 19 s, 1 worker. The release-candidate smoke run, with charts and the case table: [Smoke Test Execution Report](07-Smoke-Test-Execution-Report.md) and its visual version [Smoke-Test-Report.html](Smoke-Test-Report.html).

## 2. Changes since the previous run (rc1)

| Before (rc1) | Now (rc3) | Why |
|---|---|---|
| 186 of 189 passed; 3 failures | 194 of 194 passed | I-01 fixed; 5 new unit tests |
| F-1 "a place card opens that place's search page" failed every time | Passes | Place cards carry their location; slow sections stream in (D-19) |
| F-2, F-3 sign-in/sign-out timing failures under load | Passed in this run | Development-server compile time; not seen again. Watch in CI |

## 3. Defects found in this cycle

| ID | Summary | Status |
|---|---|---|
| D-17 | Unit test TC-170 called the live place-search service and timed out | Fixed (network stubbed) |
| D-18 | Production build failed after the move to `src/` (hero photo import) | Fixed (`@public/` alias) |
| D-19 | Place search showed nothing for 5–7 s on an empty cache (I-01) | Fixed (local places, streaming, warm-up) |
| D-20 | Leaving a page mid-stream was logged as `Render failed` (found in the 11/12 automation round: 36/36 passed) | Fixed in 0.1.0-rc4 |
| D-21 | Production images never sent HSTS (headers fixed at build time) | Fixed in rc6 (headers added by the proxy at run time) |
| D-22 | First D-21 fix replaced the main CSP over https | Caught by smoke SMK-02 over https; fixed before release |

**rc6 (15/12/2026):** unit 68/68; full Playwright run 116/116 (automation re-run alone after 2 environmental failures); smoke 19/19 over local https.

| D-23 | Planner gave the USA visa answer to a question about Japan | Fixed in rc7; unit 77/77, planner automation 13/13, planner e2e 10/10, smoke 19/19 |

All 23 logged defects are closed: [Defect Log](03-Defect-Log.md).

## 4. Coverage

From `npm run test:coverage` (352 test cases in the test-case PDF):

| Status | Cases |
|---|---|
| Automated | 97 |
| Built, test still to write | 29 |
| Feature not built yet | 179 |
| Needs a real provider or hosting | 27 |
| Manual check | 12 |
| Waiting for the owner's decision | 8 |

Requirement by requirement: [Traceability Matrix](../02-Requirements/03-Requirements-Traceability-Matrix.md).

## 5. Exit criteria

| Criterion | Status |
|---|---|
| All automated suites green | **Met** |
| No open critical or high defects | Met (I-02, the test adapters, is a known launch item, not a defect) |
| Accessibility automated checks pass | Met; manual pass still to do ([Accessibility Report](05-Accessibility-Report.md)) |
| UAT signed | Not started ([UAT Plan](06-UAT-Plan.md)) |

**Assessment:** ready for staging. Not ready for production until the launch items in the [Deployment Plan](../06-Deployment/01-Deployment-Plan.md) are done.
