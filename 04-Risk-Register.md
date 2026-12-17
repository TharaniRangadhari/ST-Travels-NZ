# Risk Register

| | |
|---|---|
| Version | 1.0 · 10/12/2026 |
| Scale | Likelihood and impact 1 (low) to 3 (high); score = L × I |

| ID | Risk | L | I | Score | Response | Owner | Status |
|---|---|---|---|---|---|---|---|
| R1 | Booking and flight-status data access is limited or costly | 3 | 2 | 6 | Start with mock feed and file import; live links after launch (FR-13 deferred) | Owner | Open |
| R2 | AI states a wrong price or entry rule | 2 | 3 | 6 | Advisor approval of every client-facing draft; no-price and official-source rules in prompts; question bank answers checked by advisors; tests that no bank answer contains a dollar amount | Builder | Mitigated in code; evaluation set open |
| R3 | Passport data leaks | 1 | 3 | 3 | AES-256-GCM encryption, masked display, never in prompts or logs, purge 30 days after the trip, breach plan in `docs/PRIVACY.md` | Builder | Mitigated |
| R4 | Spoofed client address bypasses rate limits | 1 | 2 | 2 | Forwarding headers trusted only with `TRUST_PROXY=1` (fixed defect D-01) | Builder | Closed |
| R5 | Cross-site request forgery on writes | 1 | 3 | 3 | Same-origin check on every write, SameSite cookies; automated test of every write endpoint | Builder | Mitigated |
| R6 | 12-week timeline too tight | 3 | 2 | 6 | Cut scope; defer FR-09 import and FR-13 | Owner | Open |
| R7 | Payment provider not chosen by launch | 2 | 3 | 6 | Adapter interface ready; test mode working end to end | Owner | Open |
| R8 | SQLite outgrows one server | 1 | 2 | 2 | All SQL in `src/lib/server/repo`; move to managed Postgres if needed | Builder | Accepted |
| R9 | Free place-search services change their terms or go down | 2 | 1 | 2 | Server-side proxy with cache and a backup service; option to host Photon | Builder | Mitigated |
| R10 | AI costs run over | 2 | 1 | 2 | Daily request cap, prompt caching, low-effort setting for drafts | Owner | Mitigated |
| R11 | Advisors slow to approve drafts | 2 | 2 | 4 | Counts in the workbench menu; agree who approves and within what time | Owner | Open |
| R12 | Launch pages not approved by a lawyer | 2 | 3 | 6 | Pages exist as placeholders; legal review is a launch gate | Owner | Open |
| R13 | Accessibility gaps found late | 1 | 2 | 2 | axe checks on every key page, keyboard tests; manual screen-reader pass before launch | Builder | Partly mitigated |
| R14 | Larger chains and online sites have more resources | 3 | 1 | 3 | Compete on advisor hand-off and handling of changes | Owner | Accepted |

Review monthly, and at each phase gate.
