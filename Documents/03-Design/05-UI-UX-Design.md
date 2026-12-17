# UI and UX Design

| | |
|---|---|
| Version | 1.0 · 10/12/2026 |
| Principles | Mobile first · plain NZ English · AI always labelled · prices never stated as fact · WCAG 2.1 AA |

## 1. Site map

```mermaid
flowchart TD
  H[Home: New Zealand /] --- O[Overseas /overseas]
  H --- PL[Plan a trip /plan]
  H --- Q[Get a quote /enquiry]
  H --- S[Search /search]
  H --- L[Terms and privacy /legal]
  H --- LI[Sign in /login] --- SU[Create account /signup]
  LI --> T[My trips /trips] --> TD[Trip /trips/TRP-…]
  LI --> AC[Account /account]
  LI --> W[Advisor dashboard /advisor]
  W --> WE[Enquiries]
  W --> WA[Approvals]
  W --> WD[Disruption watch]
  W --> WQ[Quote builder]
  W --> WF[Assistant answers]
  W --> WP[Planner questions]
  W --> WO[Email outbox]
```

Error pages: friendly 404 (`src/app/not-found.tsx`), 403 (`src/app/forbidden.tsx`) and a recoverable error page (`src/app/error.tsx`).

## 2. Pages

| Page | Users | Purpose | Key elements |
|---|---|---|---|
| Home | Everyone | Travel within Aotearoa | Hero (local photo), place and domestic flight search, NZ place cards with photo credits, popular routes, how it works, promises |
| Overseas | Everyone | Overseas travel | World search, popular destinations, before-you-go topics linking official sources |
| Search | Everyone | Place details or sample flights | Place summary and nearby sights; sample flights labelled "Sample fares, not live prices", each linking to a prefilled quote request |
| Plan a trip | Everyone | AI planner | Chat, "Try one of these" starters from the question bank, labelled replies, "Ask an ST advisor", side panel with hand-over button and tips |
| Get a quote | Everyone | Enquiry form | Destination, dates, travellers, contact; prefilled from search, planner or account; errors shown against each field |
| My trips / trip | Clients | Trip status, quote options, deposit, messages | Option cards, terms tick box, Pay deposit, receipt, messages |
| Account | Clients | Profile, data | Name, data export, delete account, reminder information |
| Advisor workbench | Advisors | Daily work | Side menu with counts (enquiries, drafts, alerts); each page listed in the site map |

## 3. Shared components

| Component | File | Notes |
|---|---|---|
| Site header | `src/components/SiteHeader.tsx` | Sticky; current page marked with `aria-current`; mobile menu below the breakpoint; account menu |
| Site footer | `src/components/SiteFooter.tsx` | Legal links, contact, data credits (OpenStreetMap, Wikipedia) |
| Travel search | `src/components/TravelSearch.tsx`, `PlaceSearchBox.tsx` | Tabs (places, flights); combobox with listbox suggestions |
| Trip assistant | `src/components/ChatWidget.tsx` (launcher) + `ChatPanel.tsx` (loaded on first open) | Chat and browse-questions tabs; Escape closes; conversation kept when closed |
| Forms | `src/components/forms.tsx` | `FieldError`, `FormAlert`, `errorProps()` (links errors with `aria-describedby`) |
| Badges | `src/components/ui.tsx` | `AiDraftBadge`, `ApprovedBadge`, `Badge` tones |

## 4. Visual design tokens (`src/app/globals.css`)

| Token | Value | Use |
|---|---|---|
| ink / ink-soft / muted | #2b1a1c / #5b4245 / #7a6265 | Text |
| line | #f0e1dc | Dividers, card borders |
| field | #9a8b85 | Input borders (3.3:1 against white) |
| canvas | #fffaf8 | Page background |
| brand 50–900 | rose-gold, #a85d50 at 600 | Buttons, links, focus ring (4.8:1) |
| sun, coral | #f98b51, #c8102e | Highlights, urgent counts |

Font: Inter (Latin and Latin Extended for macrons), self-hosted by Next.js.

## 5. Content rules

- NZ English, macrons kept (Māori place names such as Taupō, Kaikōura, Whakatāne).
- Money in NZD (`$1,234.50`), dates dd/mm/yyyy, NZ time.
- Prices: "Sample fare from…", "prices not confirmed", or the quoted figure only after an advisor sends it.
- Visa, entry and health: never a rule as fact; link SafeTravel or the official site.
- Every AI output is labelled: "AI draft · prices not confirmed" or "From our advisors' answers · prices not confirmed".

## 6. Accessibility design (NFR-04)

| Need | Design |
|---|---|
| Keyboard | Skip link to main content; every control reachable; visible focus ring; no focus traps; Escape closes dialogs |
| Screen readers | Labelled inputs and buttons; live regions for chat and planner replies; `role="status"` for progress; errors linked to fields |
| Contrast | Text ≥ 4.5:1; input borders 3.3:1; focus ring 4.8:1; no faded (opacity) text |
| Voice control | Accessible names start with the visible label ("Ask about your trip") |
| Motion | Pulsing launcher stops after 3 cycles and is hidden for reduced motion |
| Mobile | Layouts from 360 px; touch targets at least 44 px |
