# P3-02 — Private document uploads

Status: Implemented locally on 2026-12-14; production activation pending. [Implementation plan](../../docs/superpowers/plans/2026-12-14-private-document-uploads.md).

## Goal

Clients submit an ID once and choose the enquiries that may use it. Agents collect, review and return documents inside their assigned lead without seeing the client's private library.

## Scope

Include bilingual CRM and portal screens, review, explicit sharing in both directions, replacements, reminders, permission loss and activity history. Keep contracts and receipts transaction-specific. Exclude OCR, e-signatures, automatic reminders, bulk export, permanent deletion and public links.

## User flow

### Lead documents

1. Add Documents to [lead detail](../../src/features/leads/crm/lead-detail.tsx). Show verified versus required, due dates, request status and separate transaction records. Show an invitation action for an unlinked lead. Require accepted linkage before requesting or sharing with a client.
2. Request one or more types with optional Dubai due date and message. Explain what the recipient will receive. Show the existing request on duplicate conflict. Allow manual reminders when eligible and confirm cancellation.
3. Review all submitted files together. Show uploader, submission date, safe preview or authenticated download. Verify the current submission or reject with a required client-visible reason. Previous acceptance on another lead never pre-approves this request.
4. Allow staff to submit on behalf of a client as a lead-only record. Separately upload an agreement privately, optionally attaching an authorized deal. Confirm recipient, enquiry and version before sharing. Allow withdrawal. Request a signed return separately. Never share a replacement automatically.
5. Management can investigate access in the existing activity log. Show no private library search, other agents' enquiries or personal files outside an active grant.

### My documents

Add /portal/documents and /ar/portal/documents under the authenticated account layout and [navigation](../../src/features/client-portal/account-nav.tsx). Open requests from notification links after authentication.

- **Requests** groups items by enquiry and current agent. Display awaiting upload, pending review, verified, rejected and cancelled with overdue as a separate indicator. Show the reason and replacement action for rejection. Indicate completion only when all required items are verified.
- **My library** lists personal documents, version dates and active shares across versions. Let clients upload privately, add a new version or choose an existing matching version from a request. Before submission show the exact files, enquiry and assigned agent, explain management access and assignment transfer, and require a deliberate share action. For new personal uploads explain that submission saves a library copy. Never preselect unrelated files.
- **Manage access** lists each enquiry separately. Confirm revocation and explain that the request may reopen, other shares remain active and prior downloads cannot be recalled. Refresh the library and requests after changes.
- **Shared with me** lists explicitly shared transaction versions. Support accessible preview or download and submitting a signed return against its own request. No cross-enquiry reuse of transaction documents.

## Contracts and access

Follow the [backend-owned contract snapshot](../../docs/contracts/private-document-uploads.md), authoritative source in backend/specs/private-document-uploads/contract.md. Express enforces permissions. Use separate staff and client session forwarding, server reads and feature Server Actions for ordinary writes. Use narrowly scoped same-origin streaming handlers for multipart bodies and private downloads because the [current action limit](../../next.config.ts) is 6 MB. Keep global limits unchanged. Validate Origin, session, target and size, forward only allowed headers and stream cancellation. Never use public media or image optimization for private files.

Show allowed actions from current responses. On stale revision refresh before retry. On lost response reconcile by rereading before any explicit retry with the same operation key. Clear previews and stale rows on removal, role change, unlink or sign-out. Revalidate on return to the tab. Never persist file data or access information in browser storage.

If the page refreshes while a file is being scanned, the post-upload read must still display the saved version and its current permitted actions without a manual reload. A later change of account or enquiry must never inherit that result.

## Design

Reuse existing CRM header, labelled fields, dialogs, buttons, alerts and account layout. Provide keyboard file selection alongside drop support, removal before submission, progress and accessible live announcements. Explain PDF/JPEG/PNG, 1–5 files, 10 MiB each and 25 MiB total. Provide localized empty, loading, upload failure, retry, cooldown, unavailable preview, session expiry and partial service outage states. Retain safe form input after recoverable failures. Use semantic status text, logical spacing, isolated filenames, dialog focus return and readable mobile cards in both directions.

## Acceptance criteria

- [ ] A linked client submits both sides of an ID, reuses it for a second enquiry and revokes only the first. A third agent sees no evidence of the file.
- [ ] Reassignment updates displayed agent and rights. Unlink/relink and session loss remove stale access. Closing and reopening cannot revive prior shares.
- [ ] Staff can request, remind, review, reject, accept a replacement and cancel. A client sees the correct reason and progress without duplicate submission after retry.
- [ ] Private agreement upload, explicit sharing, external signature return and withdrawal work independently of the personal library. Staff-uploaded files stay private by default.
- [ ] Both locales pass keyboard, mobile and zoom review. Oversize, malformed, mixed valid/invalid files and service failures give actionable feedback without partial success.

## Validation

Run frontend API parity, checks and production build. Exercise two agents, management, linked and unrelated clients with disposable data. Verify both locales at 320, 390, 768 and 1440 px and native 200% zoom, keyboard flow, slow requests, duplicate clicks, stale tabs and direct file URLs. Inspect active runtime and capture synthetic evidence only.

## Rollout and risks

Expose navigation only when the backend capability is enabled. Disable document surfaces and relays on rollback. Keep existing invitation, saved property, viewing, deal and public photo flows operational. Production depends on approved private storage, scanning and retention procedures.

## Implementation evidence and activation

The default-off portal and CRM flows, same-origin relays, backend routes, private persistence, audit/inbox events and transactional-email intents are delivered. The final desktop and mobile Chromium flows passed with two linked enquiries, independent revocation, cancellation, English/Arabic responsive widths and native 200% zoom; active CRM and portal runtime diagnostics were clean. Frontend `bun run check` passed 576 tests and the production build. Backend full Vitest passed 464 tests in 107 files; the final disabled-reassignment regression and focused lead/document suite passed, as did lint, build and type checking. Fresh and populated disposable migration rehearsals plus a matched SQLite/private-file restore and database check passed.

P3-02 is enabled only in the local development environment and stays unchecked. The normal development database, media and empty private store were backed up together before the additive migration and database check. Its private directory is outside the workspace and public media with restricted local access. Portable ClamAV 1.5.5 signatures and qpdf 12.4.3 validated the live pipeline with synthetic files. It accepted a one-page PDF and rejected encrypted and zero-page PDFs. Real-scanner desktop and mobile flows passed two-sided uploads, staff sharing, rejection and replacement, reuse across two enquiries, independent withdrawal and cancellation, English/Arabic views and desktop 200% zoom. Portal and document email remain independently configured, with document email disabled. Signed-out document endpoints returned `401` with `no-store`. No deployment, push, live transactional email or production activation occurred. Enable `EMAIL_DOCUMENT_NOTIFICATIONS_ENABLED=true` only after the existing transactional-email API and worker configuration has passed a controlled-recipient check. Roll back by disabling the flags and relays while retaining the additive schema and private objects for an approved recovery decision.
