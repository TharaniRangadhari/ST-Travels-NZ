# Launch checklist

Done in code: accounts and sign-in, database, enquiries, quotes, test-mode deposits, messages, approvals, disruption alerts, AI planner and drafts (behind a switch), FAQ editor, email outbox, security headers, rate limits, data export and deletion, tests and CI workflow.

## Blocked on decisions or accounts (ST Travels NZ)

- [ ] **Payments:** choose a provider (e.g. Stripe, Windcave, POLi) and add its adapter in `src/lib/server/integrations/payments.ts`. Card details must only ever go to the provider's hosted page.
- [ ] **Email:** choose a provider (e.g. Postmark, Amazon SES), verify the sending domain (SPF, DKIM, DMARC), add the adapter in `src/lib/server/integrations/email.ts`.
- [ ] **Flight status:** choose a data feed (e.g. the GDS, FlightAware, Cirium) and add the adapter in `src/lib/server/integrations/flight-status.ts`.
- [ ] **Bookings import (GDS):** agree the file format or API access.
- [ ] **Hosting and domain:** pick a host with a persistent disk; set the settings in `docs/SETUP.md`; set up daily backups.
- [ ] **Claude API:** create an Anthropic organisation account and key, set a spending limit, then `AI_ENABLED=1`.
- [ ] **Legal:** booking terms, cancellation policy, privacy policy and complaints process written or reviewed by a New Zealand lawyer (`/legal` has placeholders). TAANZ membership details if applicable.
- [ ] **Brand:** confirm colours and logo (`src/app/globals.css`, header).
- [ ] **Content:** staff review of all page copy and every assistant answer (`/advisor/faqs`).
- [ ] **Place search:** check Photon and Wikipedia usage policies or host our own Photon.
- [x] **Hero image:** saved locally as `public/hero-lake-tekapo.jpg` (CC0).

## Before switching on

- [ ] `DATA_ENCRYPTION_KEY` generated and backed up
- [ ] First advisor account created (see `docs/SETUP.md`)
- [ ] Hourly maintenance job scheduled
- [ ] Demo data **not** loaded (`SEED_DEMO_DATA` unset)
- [ ] All checks pass: typecheck, unit, e2e, build
- [ ] A real deposit tested end to end with the live provider, then refunded
- [ ] Privacy breach plan agreed (`docs/PRIVACY.md`)
