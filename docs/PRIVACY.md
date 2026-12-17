# Privacy and data handling (technical notes)

Draft notes for the privacy policy and the Privacy Act 2020. **Needs review by ST Travels NZ and a lawyer before launch.**

## What we store and why

| Data | Where | Protection | Kept |
|---|---|---|---|
| Name, email, phone | users, enquiries | Database on our server | Until the client deletes their account (anonymised on deletion) |
| Traveller names and dates of birth | enquiry_travellers, travellers | As above | With the trip |
| Passport numbers | travellers | AES-256-GCM encryption; only the last 4 shown | Deleted 30 days after the trip ends |
| Passwords | users | scrypt hash, never stored in plain text | With the account |
| Payments | payments | Card details are never stored or seen; only the provider reference | Required for accounting records |
| Messages and AI drafts | messages, drafts | As above | With the trip |
| Audit log | audit_log | Who did what, when | Kept for accountability |

The AI provider receives only what it needs (trip ideas, option labels, flight changes), never passport, card or contact details.

## Clients' rights

- **Access:** `/account` → "Download my data" gives a JSON copy.
- **Correction:** name editable in `/account`; other changes through their advisor.
- **Deletion:** `/account` → "Delete account". Clients with a paid booking are told an advisor will contact them, because booking records must be kept.

## If there is a breach

1. Contain it: take the site offline if needed, change `CRON_SECRET`, the Anthropic API key and any provider keys, and sign everyone out (`DELETE FROM sessions`). If the encryption key may have leaked, re-encrypt passport numbers with a new key.
2. Work out what was accessed, using the server logs and the audit log.
3. If it is likely to cause serious harm, notify the **Office of the Privacy Commissioner** and affected people **as soon as practicable** (Privacy Act 2020, Part 6). Use the Commissioner's NotifyUs tool.
4. Record what happened and what was changed.
