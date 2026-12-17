# Accessibility Report

| | |
|---|---|
| Version | 1.0 · 10/12/2026 |
| Standard | WCAG 2.1 AA (NFR-04) |
| Method | Automated axe scans (Playwright) for serious and critical issues, automated keyboard walk-throughs, manual checks of contrast and names |

## 1. Pages checked automatically

| Page | axe scan | Keyboard walk-through |
|---|---|---|
| Home `/` | Pass | Pass |
| Overseas `/overseas` | Pass | Pass |
| Plan a trip `/plan` (empty and after a reply) | Pass | Pass |
| Get a quote `/enquiry` | Pass | Pass |
| Terms `/legal` | Pass | — |
| Sign in `/login`, Create account `/signup` | Pass | Pass |
| Trip page after paying a deposit | Pass | — |
| Advisor approvals | — | Pass |
| Advisor planner questions | Pass | — |

Keyboard checks confirm: a skip link moves focus to the main content; every control is reachable with Tab; focus is always visible; Tab never gets stuck (date fields and the development overlay excepted); the mobile menu and the trip assistant open and close by keyboard, and Escape closes the assistant.

## 2. Issues found and fixed

| Issue | WCAG | Fix |
|---|---|---|
| Input borders 1.2:1 | 1.4.11 Non-text contrast | `field` colour, 3.3:1 (D-09) |
| Focus ring too faint | 1.4.11, 2.4.7 | brand-600 ring, 4.8:1 (D-09) |
| Assistant launcher name didn't match its label | 2.5.3 Label in name | Name starts with "Ask about your trip" (D-10) |
| Inactive question bank entries faded below contrast | 1.4.3 Contrast | No opacity fading (D-15) |

## 3. Still to do (needs a person)

| Check | Why it can't be automated | Owner |
|---|---|---|
| Screen reader pass with NVDA (Windows) and VoiceOver (iPhone) on the key journeys | Automated tools can't judge whether announcements make sense | Builder and QA |
| Real phones at 360 px and 390 px (NFR-05) | Touch, zoom and keyboard behaviour on devices | Builder and QA |
| 200% zoom and text spacing | Visual judgement | Builder and QA |
| Plain-language review of page copy and help answers | Judgement | Advisors |

Automated tools find roughly a third of accessibility problems; the manual pass is part of the go-live criteria.
