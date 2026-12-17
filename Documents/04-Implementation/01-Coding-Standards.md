# Coding Standards

| | |
|---|---|
| Version | 1.0 · 10/12/2026 |
| Applies to | All code in this repository, written by people or AI tools |

## 1. General

- TypeScript strict mode everywhere; `npm run typecheck` must be clean.
- Small, named functions with a comment saying **why** where the reason isn't obvious. No commented-out code.
- Plain NZ English in user-facing text; macrons kept.
- Read the Next.js guide in `node_modules/next/dist/docs/` before using an API: this version differs from older ones (see `AGENTS.md`). Example: images use `loading="eager"` with `fetchPriority="high"`; `priority` is deprecated.

## 2. Layering rules

| Rule | Why |
|---|---|
| SQL only in `src/lib/server/repo/*` | One place to review queries and to change database |
| Files that touch the database, secrets or AI start with `import "server-only"` | Stops them being bundled for the browser |
| Provider code (payments, email, flight status) only in `src/lib/server/integrations/` | One place to swap test adapters for real providers |
| Import with aliases: `@/` = `src/`, `@data/` = `data/`, `@public/` = `public/` | Paths survive moving files; TypeScript doesn't check image imports, so a wrong path only fails at build |
| Client components call the API through `src/lib/api-client.ts` | Consistent errors and field messages |
| Pages that read the database at request time call `await connection()` | Prevents build-time rendering against the wrong database |
| Shared types in `src/lib/types.ts`, `src/lib/kb-types.ts`, `src/lib/plan-types.ts` | One definition for both sides |

## 3. API handlers

- Wrap every handler in `route()` (same-origin check on writes, JSON errors).
- Read bodies with `readJson(request, schema)`; define the schema in `src/lib/validation.ts` and reuse it in the form.
- Check access first: `requireApiUser()` or `requireApiAdvisor()`; return **404** for other people's records.
- Rate-limit public and costly endpoints with `rateLimit(request, name)`.
- Write an `audit()` entry for approvals, sends, payments, edits and account changes.
- Never log request bodies or personal data. Log through `logger(scope)` from `src/lib/server/log.ts`, not `console`, so production logs stay structured.

## 4. Data

- Money as integer cents; format with `formatNZD` only for display.
- Dates stored as ISO strings in UTC; trip dates as `yyyy-mm-dd`; display dd/mm/yyyy in NZ time (`src/lib/time.ts`).
- Schema changes only through a new numbered migration in `src/lib/server/db/migrations.ts`; never edit an applied migration.
- New reference content goes in `data/*.json` and `seedReference()`; it fills empty tables only.
- Passport numbers only through `encrypt()`/`decrypt()`; display the last characters only.

## 5. AI

- AI output is a draft: stored as pending or labelled on screen; never sent without approval.
- Prompts say: no price, visa, entry or health rule as fact; link official sources; no passport or card numbers.
- Use structured output with a zod schema; keep only `https://` sources.
- Always handle `AiUnavailable` with a safe fallback.

## 6. UI and accessibility

- Every input has a `<label>`; errors use `FieldError` and `errorProps()`.
- Buttons and links have names that start with their visible text.
- Don't fade text with opacity; use colours from `src/app/globals.css` that meet contrast.
- Test new pages with axe (`expectAccessible`) and the keyboard.

## 7. Tests

- Every fixed defect gets a test that fails without the fix (NFR-11).
- Put case numbers in test titles: `test("[TC-021 TC-034] …")`.
- Unit tests in `tests/unit`, API and journey tests in `tests/e2e`, UI automation with page objects in `tests/automation`.
- Tests create their own data and don't rely on order (except `zz-rate-limits`, which runs last on purpose).

## 8. Shell and scripts

- Edit regular expressions with an editor, not through shell heredocs or `node -e`, which can drop backslashes (this caused defects D-02 and two broken test regexes).

## 9. Version control

- Small commits with a clear message; never commit `.env*` (except `.env.example`), `.data/` or build folders.
- A person reviews every AI-written change before merge.
