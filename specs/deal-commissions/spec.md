# P3-03 — Deal commissions and agent shares

Status: Implemented locally — 2026-12-07. The backend migration/API and CRM screens are locally verified. The original local database received the additive P3 migrations after a consistent backup and integrity check; deployment and production readiness remain pending.

## Goal

Give Managers/Admins a clear record of agency commission collection and agent payments, and let Agents view their own entitlement and outstanding balance.

## Scope

- Agreed: track the agency commission and each agent's share; block agent payment until the agency receives the full commission.
- Implemented v1: one active deal per Won lead, retained void predecessors for audited correction, one agent per deal, AED, per-deal percentage, manual receipt/payment recording, partial amounts, correction history and role-specific summaries.
- No bank transfers, invoices, tax calculations, automatic commission rates, multi-agent splits, refunds, client portal access or document uploads. The backend owns financial rules, access and integer calculations.

## User flow

1. Changing a lead to Won keeps existing pipeline behavior. Admin/Manager use `GET /api/v1/staff/deals/by-lead/:leadId` to show **Record deal** when a Won lead has no deal, or **View deal** for its latest active/void deal. An existing deal remains accessible if the lead is reopened; no financial record is created automatically. Lookup failure shows Retry rather than assuming no deal. Historical Won leads can be recorded explicitly.
2. Manager confirms property, agent, sale/rental purpose, actual deal value, closing date, agency commission and agent share percentage. Preview the agent amount and agency retained amount, then submit. These values are agreed per deal; do not copy the listing price or an assumed standard commission rate as confirmed terms.
3. `/crm/commissions` lists commission records, filters, pagination and summaries. `/crm/commissions/new?leadId=<uuid>` and `/crm/commissions/[id]` support creation/detail. Navigation label is **Commissions** for staff, **My commissions** for Agents. Creation is Admin/Manager only; a bare new route without a lead explains how to choose a Won lead.
4. Deal detail shows terms, collection, agent payment and chronological history. Collection begins **Not received**, then **Partially received**, then **Fully received**. Agent state stays **Awaiting collection** until full collection, then **Ready to pay**, **Partially paid**, **Fully paid**. A void record shows a persistent **Void** badge and no financial-entry actions. For Managers/Admins, `currentLeadStage` drives a warning when the lead is no longer Won; explain that financial records remain unchanged and refresh the stage with detail. Agents receive no stage field or lead warning.
5. Manager records receipt amount, business date and optional reference/note; backend returns refreshed totals. Recording full collection unlocks **Record agent payment**, but never pays automatically. Explain why payment is blocked and show the remaining collection amount.
6. Manager records an agent payment explicitly, up to outstanding entitlement. Show paid and remaining amounts. Financial forms use clear **Record receipt**/**Record payment** wording, not wording that implies a bank transfer.
7. Terms can be edited only before the first financial entry. To correct an erroneous entry, Manager/Admin selects **Void entry**, supplies a reason and confirms; history remains visible. Receipt void is blocked while it would invalidate an active payout. Voiding an empty deal also requires a reason and keeps its history. Real refund handling is excluded.

   For mistaken locked terms, Manager/Admin corrects erroneous entries first, voids the empty deal, then selects **Create corrected deal** on the latest void deal. A dedicated `/crm/commissions/[id]/replacement` form requires a reason and fresh confirmation of terms, keeps the same lead, and warns that no receipt/payment is copied. The lead must be Won. The successor starts uncollected/unpaid and needs full collection before payment. Only one successor may be created; stale/competing submissions refresh to the existing successor. Manager detail links earlier/later records; Agent DTOs expose neither cross-agent chain links nor correction reasons.

8. Agents see only their own backend-redacted commission records, entitlement amount, collection/payment states and payout history. Do not display the percentage together with entitlement, because that would reveal agency commission by calculation. Percentage remains visible to Managers/Admins. Do not display agency totals, receipts, deal value, manager notes or other agents' filters. Lead reassignment does not change the recorded commission agent's access.

## Contracts and access

- The backend-owned contract lives in companion repository `backend/specs/deal-commissions/contract.md`; the local [`docs/contracts/deal-commissions.md`](../../docs/contracts/deal-commissions.md) mirror, OpenAPI snapshot and generated `src/lib/api/generated/deal-commissions.d.ts` are current.
- Private server reads and feature Server Actions forward only staff credentials. Verify live staff, rendered actor identity and current role before writes; backend independently enforces every rule. Reject stale-tab account changes without mutation. No backend origin exposed to the browser.
- Inputs use integer fils and share basis points; labelled AED/percentage fields parse decimal text strictly. Backend owns rounding and totals. Summary values are decimal fils strings to avoid overflow across many deals; use exact formatting without unsafe Number coercion.
- Versioned writes include `submissionId` and `expectedVersion` (creation uses `expectedLeadVersion`). Preserve uncertain outcomes, read current detail/history and require explicit further intent. No automatic retry or success claim after a lost response. Preserve form values on errors; stale-version conflict asks for review.
- Conflict recovery must keep all saved terms visible alongside a retained draft after refresh, including actual deal value, purpose, closing date and share. Opening the saved deal from a financial dialog must close the dialog and refresh the financial history.
- A failed reconciliation recheck clears the previous retry/open verdict; another successful check is required before retry. Retained term snapshots are identified as last checked when the latest read fails.
- Do not offer unauthorized controls or rely on hidden UI for security. The existing property delete caller explains `DEAL_REFERENCE_EXISTS` and preserves the archive flow. Database references also protect lead/staff history; this feature adds no lead or staff hard-delete endpoint.

## Design

- The eight-column commission table is shown from 1280px upward; below that width use the existing readable record cards, including tablet widths. Other CRM tables retain their existing breakpoint. Verify card/table visibility as well as page overflow, because clipped columns can pass a document-width check.

- Compact professional CRM layout using existing PageHeader, FilterPanel, DataTable, CollectionPagination, labelled fields, React Hook Form/Zod, Button, Alert and confirmation-dialog primitives. Feature-specific components under `src/features/deal-commissions/`; thin route entries under `src/app/[locale]/(staff)/crm/commissions/`.
- Read summaries from the backend using the same filters as the table. Query-keyed Suspense keeps headings/filters visible; include empty, loading, no-matches, forbidden/not-found and recoverable service-error states.
- At narrow widths stack summaries/terms and keep actions visible without page overflow; follow existing table overflow conventions. Use labelled currency/share/date fields, visible focus, status text alongside color, linked errors and status announcements. Confirmation identifies amount and action.

## Acceptance criteria

- [x] Won lead to deal to partial/full receipt to partial/full agent payment works without implicit financial writes.
- [x] Commission AED 20,000 at 50% gives AED 10,000 entitlement; AED 10,000 collection blocks payouts, AED 20,000 unlocks them, and separate payment records update outstanding balance.
- [x] Terms locking, corrections and void records show accurate reasons, totals and recoverable conflicts; no destructive history removal.
- [x] Mistaken locked terms can be replaced through the latest void deal with old history retained, a mandatory reason, zero new balances and no branching successors.
- [x] Lead lookup finds the latest active/void deal; lookup outages do not offer duplicate creation, and reopened-lead warnings use the explicit current-stage field.
- [x] Agents see only their own redacted records and totals; lead reassignment and stale-tab account switching do not bypass access.
- [x] Duplicate clicks, response loss and concurrent writes do not duplicate entries or falsely claim success.
- [x] Desktop/mobile, keyboard, 200% zoom and money/date formatting are verified; existing pipeline/reporting and deletion recovery still work.
- [x] API parity, formatting, lint, typecheck, tests, production build, browser smoke and final docs reconciliation pass before delivery is marked complete.

## Validation

Unit tests cover strict money/share parsing, exact summary formatting, safe action forwarding and rendered-actor binding. Disposable backend/browser tests cover Won creation, idempotency, receipt thresholds, payout bounds, corrections, Agent redaction, reassignment and concurrency, including replacement/lookup/stage-warning recovery. Backend `bun run check` passed with 430 tests in 100 files; frontend `bun run check` passed API parity, lint, format, typecheck, 502 tests in 70 files and a production build. The earlier 10 commission Playwright cases passed cleanly after the tablet layout repair, with form/list/detail captures at 1440/768/390/320 and native 200% detail zoom. The later 12-case desktop/mobile review matrix had ten passes; its two failures were an ambiguous test selector, and the corrected stale-edit cases passed in a focused desktop/mobile replay. Active-page Next DevTools inspection reported no errors; the receipt dialog contained focus and closed with Escape. The broader 22-case portal/commission matrix was not clean in a single attempt because of an unrelated shared visual-QA sign-in limit and portal capability timeouts.

Fresh browser verification on 2026-12-07 passed all 12 commission scenarios in one desktop/mobile Chromium run. Direct browser checks verified applied agent names, rejection of year-zero date filters, valid future filter bounds, dialog focus and Escape dismissal. The final direct run had no browser console/page errors or Next.js runtime errors. Screenshots at 1440/768/390/320 and native 200% zoom were inspected. Tests used disposable data; full-row fingerprints confirmed the original business records remained unchanged. Evidence is under `.delivery-work/deal-commissions/browser-request-results/`.

## Rollout and risks

The implementation has an additive backend migration and no new library. Preserve financial records during rollback and keep old API behavior except documented protected-reference deletion conflicts. A consistent SQLite backup preceded applying the five pending additive migrations to the original local database. Full-row fingerprints and counts for User (4), Lead (4), Property (15), Viewing (3), Task (2), LeadNote (1) and LeadActivity (60) remained unchanged; `foreign_key_check` and `db:check` passed. No changes to client portal or existing lead-based performance definitions. Deployment, production readiness and live email verification remain separate.

## Implementation evidence

See Validation. Final feature-specific browser evidence is stored under `.delivery-work/deal-commissions/`, including `tablet-green-results`, commission replay captures and runtime inspection evidence.
