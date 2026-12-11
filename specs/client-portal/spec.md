# P3-01 — Client portal

Status: Verified locally — 2026-11-30. Its additive migration is applied to the original local database; production activation, live SMTP/inbox verification and deployment remain separate.

## Goal

Give clients a simple account for saving properties and reading viewing appointments arranged by staff.

## Scope

- Free name/email/password signup with email verification, login/logout and password recovery.
- Saved/unsaved properties and read-only upcoming/history viewing lists.
- Invitation acceptance and small CRM lead-detail controls for inviting/revoking; Manager/Admin recovery unlink.
- Exclude client booking, rescheduling, cancellation, chat, documents, commissions, localization, account email editing, CRM lead screens and automatic contact/inquiry matching. Registering/saving creates no CRM lead. Public inquiries keep their current behavior.
- Agreed permissions: Agents invite only from currently assigned leads; Managers/Admins from any lead. Only a verified account matching the invitation email accepts. Express enforces these rules.

## User flow

1. Visitors keep browsing without an account. A Save control on public property cards/details offers client login/registration and a safe same-origin return path. Login alone never silently performs a prior write; the client confirms Save after returning.
2. `/portal/register` collects name/email/password and shows generic verification instructions. `/portal/verify-email` handles verification/expired-link outcomes and resend guidance, then returns to `/portal/login`; verification does not auto-login. Unverified accounts cannot use portal data.
3. `/portal/login`, `/portal/forgot-password` and `/portal/reset-password` provide conventional credentials/recovery, safe errors and resend/retry states. Reset invalidates existing client sessions. Existing staff `/login` remains separate.
4. `/portal` redirects to `/portal/saved-properties`; portal navigation contains Saved properties, My viewings and Sign out. Clients without CRM links can use saves and see a plain empty appointments message.
5. Saves persist across devices/sessions. Render public listing cards for eligible listings and a generic unavailable row with Remove for listings no longer eligible. Hard-deleted records disappear. Show loading, empty, paginated, limit-reached and retry states without falsely reporting a successful write.
6. CRM lead detail offers Invite to client portal only to authorized staff, using the existing lead email. Explain missing email and let staff use the existing lead edit flow; no email override or client-account search. Show pending/linked state, resend/revoke controls and Manager/Admin confirmed unlink. A send success means submitted, never guaranteed delivery.
7. Client opens `/portal/invitations/accept#token=...`, signs in/registers/verifies if needed, then reopens the original email link. The page explicitly confirms connection before POST acceptance. Capture token in memory and remove URL fragment; no token localStorage. Wrong account/expired/stale invitation gets generic guidance to contact the agent for a new invite, without revealing lead data.
8. `/portal/viewings` has Upcoming and History tabs with pagination/Refresh. Display property title/location, date, start/end time in Asia/Dubai and status. Public property links are optional according to the server DTO. No appointment edit controls or internal feedback. CRM updates appear on refresh; no SSE required.

## Contracts and access

The backend owns the authoritative API contract; this repository carries a [local contract mirror](../../docs/contracts/client-portal.md), generated [client portal types](../../src/lib/api/generated/client-portal.d.ts) and an [OpenAPI snapshot](../../docs/contracts/client-portal.openapi.yaml). Implemented routes include `/api/v1/client-auth/*`, `/api/v1/client/saved-properties`, `/api/v1/client/viewings`, `/api/v1/client/invitations/accept` and staff lead invitation/link controls.

- Native client auth stays on its native protocol. Proposed separate client-auth instance/models/secret/cookies isolate staff and client sessions, including identical emails in both identity stores. Never reuse the staff auth provider or role defaults for client authorization.
- The allowlisted native client sign-out accepts an origin-validated request with no body. The same-origin proxy bounds the actual request stream, forwards non-empty content regardless of framing headers, and preserves an empty stream as bodyless rather than synthesizing an empty JSON payload; selected client-cookie forwarding and every other native-auth allowlist rule remain unchanged.
- Portal reads use server-only backend transport and live verified client sessions; mutations use feature-owned Server Actions with runtime validation, allowlisted client cookie/Origin forwarding and safe serializable results. Forward only the selected realm's credentials. No browser/API_URL exposure, direct persistence access or cross-repository source imports.
- Private portal data uses no-store and cannot enter static/public caches. A cookie-presence redirect is optional UX only; Express and server reads remain authoritative. Client auth cannot open CRM or authorize staff routes.
- Proposed defaults: name 1–120 trimmed characters; email trim/lowercase, <=254; password 12–128 without trimming; verification expiry one hour; reset expiry 30 minutes; invite expiry seven days; session eight hours. These are reviewable engineering defaults, not previous user decisions.
- Lists default to 20 items, maximum 50. Saves capped at 200. Backend returns generic unavailable saves and only the allowlisted appointment DTO. One client may link multiple leads; each lead links at most one client. All past/future appointments on accepted linked leads are visible, without their lead details. Accepted links survive staff reassignment/contact edits; pending invites invalidate on any lead version change and require resend.
- Optional header, Save and CRM connection controls resolve in local loading/error boundaries instead of blocking unrelated public content or the core lead detail. Initial saved-state reads use the authenticated IDs-only `/api/v1/client/saved-properties/state` projection (maximum 200 IDs) rather than fetching full property pages.
- Manager/Admin unlink removes appointment access on the next request. No automatic relinking. Preserve uncertainty on network failures: re-read saves/link state before offering another mutation; never auto-retry invitation sends or accepts.

## Design

Use the existing public visual tokens, public layout components, PropertyCard/Grid where compatible, labelled fields, FieldError, Alert and Button; use shared PageHeader in the CRM lead panel context. Portal is a small public-style account area, not the staff workspace. Reuse existing pagination and form patterns without adding a new component library.

Use semantic Save/Remove buttons with accessible pressed state, visible focus, labelled errors, pending/duplicate-submit guards and success announcements. Client auth forms use the existing React Hook Form/Zod conventions. Password fields support password managers and suitable autocomplete. Preserve navigation and entered non-password content on recoverable errors; do not persist passwords/tokens in browser storage. Validate return paths against a fixed same-origin portal/public path allowlist; reject external and protocol-relative URLs.

Verify keyboard-only operation, 320/390/768/1440px layouts, native 200% zoom and long titles/locations. Avoid nested interactive controls in property-card links; place save actions in a valid sibling action region. No visual mockup is approved by this document.

## Acceptance criteria

- [x] A visitor registers, verifies, logs in/out and resets a password with clear expiry/resend/failure states; unverified users cannot use the portal.
- [x] Saved properties persist with explicit save/remove state, no duplicate saves, correct pagination/limit and unavailable/deleted behavior.
- [x] Signup/save/inquiry does not create or claim a CRM lead, including matching contact details.
- [x] Authorized staff invitation controls respect current ownership; Managers/Admins can invite agency-wide and confirm unlink; Agent unlink is unavailable and rejected server-side.
- [x] Invitation works for existing/new accounts only after matching-email verification and explicit acceptance; wrong-account/expired/stale/revoked/superseded/concurrent/replay cases are safe.
- [x] My viewings shows only linked-lead appointments, all three statuses and Dubai times; upcoming/history pagination and refresh reflect CRM changes and unlink.
- [x] Client responses/UI exclude internal notes, feedback, tasks, private owner/contact data and CRM links; no viewing mutation is offered or permitted.
- [x] Staff/client sessions stay isolated in a shared browser; pending/network-error flows do not falsely report success or silently retry writes.
- [x] Keyboard, mobile, long-content and native-zoom checks pass; route/runtime checks and repository quality gates pass.
- [x] Backend contract parity and final documentation reconciliation pass before marking P3-01 complete.

## Validation

Frontend `bun run check` passed API parity, lint, formatting, generated-type/type checks, 487 tests in 67 files and the production Webpack build. Backend `bun run check` passed lint, formatting, type check, build and 417 tests in 96 files; fresh/populated disposable migration coverage and `bun run db:check` also passed. The focused browser run passed 15 cases with three intentional mobile-duplicate skips (18 registered), including all eight portal cases, 320/390/768/1440 layouts and native 200% zoom. Captured SMTP and disposable SQLite covered the auth, save, invitation, viewing, redaction and realm-isolation flows. A prior broader 102-case browser attempt had six failures; each has a passing focused replay, but this is not a single clean full-browser-matrix result. The 2026-12-01 correction then passed a fresh frontend `bun run check` with 491 tests in 67 files, 18 focused client-portal unit tests, and all 12 client-portal Playwright cases across desktop and mobile; runtime inspection of open saved-properties/login pages reported no configuration or session errors.

## Rollout and risks

Portal defaults off through backend `CLIENT_PORTAL_ENABLED`; the capability read suppresses portal entry/save/invite controls when unavailable and Express denies portal business/auth endpoints. The original local database migration was backed up and applied with the P3 additive migration set. Production activation still requires shared ingress and mail limits across instances, provider budget allocation and controlled-recipient SMTP/inbox verification. Do not extend P3-04 audit-log event coverage or change Phase 1/2 release gates implicitly. Disabling the feature stops portal access while retaining saved/link data for a compatible re-enable.

## Implementation evidence

### Review corrections — 2026-12-01

Status: Verified locally. This is a frontend recovery/intent correction; the backend HTTP contract, persistence and ownership rules remain unchanged.

- Bind a saved-property write to the client identity that supplied the rendered saved state. Compare that expected identity to the live authenticated client in the Server Action before any write; never use the expected identity as backend authorization. Account changes must perform no write and require fresh state plus another explicit user action.
- Saved-list save/remove controls return to `/portal/saved-properties` after reauthentication, including unavailable-property placeholders. Public listing/detail controls retain their public-property return path. Return paths remain allowlisted and no write is automatically replayed after login.
- [x] A stale tab rendered for Client A cannot add/remove Client B's saved properties after another tab changes the shared session. Reconciliation also refuses to read Client B's saved state into Client A's rendered control; a refresh remounts current state before another explicit action.
- [x] An unavailable saved property remains removable after a lost/expired session without navigating to its public 404 page.
- [x] Regression tests, affected frontend checks and a fresh scoped review verify both corrections. Focused unit tests cover the no-write/no-read account mismatch; all 12 disposable-fixture portal browser cases cover desktop and mobile, including both regressions. The frontend gate passed with 491 tests in 67 files; runtime inspection reported no configuration or session errors on open portal pages.

Implementation and verification are recorded above and in the delivery plan. No live SMTP/provider inbox test, deployment, commit or push was performed.
