# Frontend project specification

Status: Project overview. Foundation, staff authentication/roles, property management, public discovery and demo data are verified.

## Verified locally P3-03 — deal commissions

[Feature specification](specs/deal-commissions/spec.md), [local contract mirror](docs/contracts/deal-commissions.md) and [delivery plan](docs/superpowers/plans/2026-12-07-deal-commissions.md) verify explicit Won-lead deals, receipt collection, full-collection-gated agent payments, corrections and role-redacted records. Backend `bun run check` passed 430 tests in 100 files; frontend `bun run check` passed 502 tests in 70 files and build. The earlier commission Playwright suite passed 10/10 after the tablet layout repair; a later 12-case review matrix had two ambiguous-selector failures, followed by a passing focused desktop/mobile replay. A consistent backup preceded applying all five pending additive migrations to the original local database; existing-row fingerprints/counts, `foreign_key_check` and `db:check` passed, and normal servers were restarted and health-checked. Deployment and production activation are not claimed.

## Verified locally P3-01 — client portal

[Feature specification](specs/client-portal/spec.md), [local contract mirror](docs/contracts/client-portal.md) and [delivery plan](docs/superpowers/plans/2026-11-27-client-portal.md) verify isolated client email/password accounts, saved properties and staff-invited read-only viewing access. The backend owns the authoritative API contract. Backend checks (417 tests), fresh/populated disposable migrations and `db:check`; frontend API parity, quality gate (487 tests) and production build; focused browser coverage (15 passed, three intentional duplicate skips) and native 200% review passed. A prior broader 102-case browser attempt was not clean: each of its six failures has a passing focused replay. Its additive migration is applied to the original local database; production activation, live SMTP/inbox verification and deployment remain separate.

## Verified locally P3-04 — record activity log

[Feature specification](specs/record-audit-log/spec.md), local [contract snapshot](docs/contracts/record-audit-log.md) and [implementation plan](docs/superpowers/plans/2026-11-26-record-audit-log.md) verify the Admin/Manager agency-wide investigation screen, including Admin actions; Agents retain existing lead timelines. Frontend `bun run check` passed API parity, lint, format, typecheck, 457 tests in 63 files and production build. Dedicated browser verification registered 10 tests: 9 passed and one intentional duplicate-mobile native-zoom skip. Its additive migration is applied to the original local database; backend ownership, deployment, production retention/backup decisions and earlier roadmap release gates remain separate.

## Verified P2-07

The [agent performance reporting specification](specs/agent-performance-reporting/spec.md), [backend contract snapshot](docs/contracts/agent-performance-reporting.md) and [implementation plan](docs/superpowers/plans/2026-11-18-agent-performance-reporting.md) verify the read-only `/crm/reports/agents` workflow and its authoritative backend report. It uses Dubai date windows, role-scoped historical aggregates, provable assignment attribution, first-ever Won credit, recorded follow-up cohorts and explicit coverage limits. Backend quality gates passed with 310 tests in 65 files; frontend quality gates passed API parity, lint, format, typecheck, 440 tests in 62 files and build. Separate clean serial desktop/mobile projects accounted for all 508 discovered browser cases with zero failures; a separate dashboard fixture passed 16/16. No deployment, normal-database migration or native Safari verification is claimed.

## Verified P2-05

The [lead duplicate detection specification](specs/lead-duplicate-detection/spec.md) verifies backend-owned canonical phone matching, scoped CRM warnings/acknowledgement, counts/filtering and lead-import v2 review, with no public duplicate disclosure. The [backend contract snapshot](docs/contracts/lead-duplicate-detection.md) mirrors the backend narrative contract. Patched frontend/backend checks, disposable migration verification, runtime inspection, responsive/native-zoom review and the final clean serial browser run passed. No deployment or normal-database migration is claimed.

## Verified P2-06

The [lead temperature tags specification](specs/lead-temperature-tags/spec.md), [backend contract snapshot](docs/contracts/lead-temperature-tags.md) and [implementation plan](docs/superpowers/plans/2026-11-17-lead-temperature-tags.md) verify manual staff temperature, default Not assessed, detail/list/pipeline presentation, scoped list/pipeline/export filtering and activity history. Frontend final `bun run check` passed API drift, lint, formatting, typecheck, 416 tests in 61 files and production build with 20 static outputs. The browser matrix covers all 486 current tests exactly once: 419 passed and 67 expected skips, with no failures/missing/unexpected/duplicates. It combines the November 17 interrupted run (207 completed cases) and the November 18 resumed fresh-fixture run (222 passed, 57 expected skips), and is not represented as one uninterrupted clean run. Responsive review passed at 320/390/768/1440px, native 200% zoom passed at 1280 physical/640 CSS pixels, keyboard review passed, and the November 18 runtime inspection was clean. No deployment or normal-database migration is claimed.

## Purpose and scope

Provide the Avenor Properties public website and internal staff CRM interface in one independently versioned frontend repository. Deliver one verified feature slice at a time. The client portal is later, optional work.

This file defines project-wide scope and boundaries and indexes existing specifications. Detailed behavior, contracts and acceptance criteria belong in feature specs; this overview does not replace them or mark planned features delivered.

## Delivered maintenance

**Locally verified follow-up:** [Redis notification transport compatibility](specs/notification-redis-pubsub/spec.md) records unchanged frontend behavior with backend opt-in Redis Pub/Sub cross-process refresh hints. The browser still uses the existing SSE/inbox contract and receives no Redis credentials or message envelope. Frontend product code, configuration and API snapshots are unchanged; production activation is not claimed.

- The [CRM notifications](specs/crm-notifications/spec.md) feature verifies P2-02 with a persistent, session-scoped CRM inbox, unread/read state and live SSE invalidation for lead assignment/reassignment. The delivered inbox also has viewing-change, due-task and staff-inquiry producers. The frontend uses the backend-owned notification snapshot and maintains one responsive, accessible bell/stream per CRM workspace. Targeted desktop/mobile browser coverage and active-page runtime inspection passed; backend Redis fanout is locally verified as an opt-in follow-up, while deployed ingress and email delivery activation are not included.
- The [website enquiry acknowledgement specification](specs/lead-auto-reply/spec.md) verifies local P2-01 behavior for new website enquiries with optional email. Existing form receipts remain delivery-neutral and expose no email metadata; the backend owns the encrypted ledger, queue and worker. Manual/import triggers, WhatsApp, viewing/auth emails and live-mail authorization remain out of scope.

- The [shared transactional email compatibility specification](specs/transactional-emails/spec.md) verifies unchanged frontend contracts while the backend extends delivery to staff assignment, viewing changes, due tasks and enquiries, plus customer viewing confirmation/reminder/reschedule/cancellation. The 2026-11-23 frontend gate passed API checks, lint, formatting, typecheck, 440 unit tests and build; one clean captured-SMTP Edge run passed 18 selected desktop/mobile cases. New backend groups default off; live SMTP, normal-database migration, activation and deployment remain separate.

- The [CRM property matching](specs/property-matching/spec.md) feature verifies P2-03: a compact lead-detail panel sends explicit Buy/Rent, maximum AED, area, property type and exact-bedroom filters through a same-origin handler to the backend-owned read-only match route. It retains current lead authorization, local retry/pagination state and shareable public-listing links; no extraction, provider, migration or deployment is included. Frontend checks, targeted desktop/mobile browser coverage, OpenAPI snapshot parity and authenticated isolated runtime inspection passed.

- The [compact CRM account popover](specs/crm-account-popover/spec.md) replaces the account drawer/inline sign-out presentation with an anchored non-modal popup while retaining existing Better Auth session and sign-out behavior, provider state, navigation and mobile drawer. Browser, unit, lint, type, production-build and normal-runtime evidence is recorded. No backend contract, dependency or public-page change is included; the repository-wide formatter retains inherited CRLF-only differences.

- The [compact CRM overview](specs/crm-overview-compact/spec.md) applies the workspace header and shorter metric cards to `/crm`. It preserves existing authorized metrics, charts, calculations, refresh behavior and sidebar. Browser, unit, lint, type, production-build and normal-runtime evidence is recorded; no backend contract or public-page change is included. The repository-wide formatter retains inherited CRLF-only differences.

- The [compact CRM property inventory toolbar](specs/crm-property-inventory-toolbar/spec.md) delivers local `/crm/properties` header spacing, a compact search/sort/Apply row, retained inline advanced filters and applied chips without changing the sidebar, table, public pages or backend contract. Its [implementation plan](docs/superpowers/plans/2026-11-03-crm-property-inventory-toolbar.md) records passing frontend checks and targeted browser coverage. Native 200% browser zoom is unverified, and the full format check does not pass because browser support and pre-existing CRLF-only differences prevent those final gates; this maintenance does not change roadmap completion.

- The [shared CRM workspace presentation](specs/crm-workspace-presentation/spec.md) delivers opt-in compact headers, toolbars/chips, table/status/pagination presentation and Viewings calendar styling for `/crm/properties`, `/crm/leads`, `/crm/tasks` and `/crm/viewings`. Each feature keeps its existing queries, permissions and workflow; Pipeline and embedded lead panels retain their default presentation. The [implementation plan](docs/superpowers/plans/2026-11-03-crm-workspace-presentation.md) records evidence. No backend API/schema/configuration/dependency, sidebar or public-page change was made. Native 200% browser zoom and the inherited full-format baseline remain open validation items.

- The [Sales pipeline workspace header and toolbar](specs/crm-pipeline-toolbar/spec.md) is a follow-up that opts Pipeline into the shared header, toolbar and chips while retaining its existing board, drag/drop and query behavior. Browser, unit, lint, API-drift, type, production-build and normal-runtime evidence is recorded. No backend contract, sidebar or public-page change is included; the repository-wide formatter retains inherited CRLF-only differences.

- The [public agency pages redesign](specs/public-agency-pages-redesign/spec.md) delivers selected images 1/5/9 for the directory, agent profile and Contact page, including the directory enquiry presentation and additive backend languages projection. The [implementation plan](docs/superpowers/plans/2026-11-02-public-agency-pages-redesign.md) records delivery evidence. Canonical native 200% browser zoom remains unverified; this presentation delivery does not complete P1-14 or P1-18.

## Verified baseline

- The [pull request branch naming workflow](specs/branch-naming/spec.md) is locally verified for PRs into main. GitHub-hosted execution and required-check activation remain pending.

- Sales pipeline Kanban at `/crm/leads/pipeline` provides six stage columns, accessible drag/explicit moves, URL filters, per-stage pagination and conflict/session recovery using existing lead contracts. See the verified [sales-pipeline specification](specs/sales-pipeline/spec.md).

- Public homepage/listing headings, search panels and property grids share verified application components; ordinary public search and inquiry fields reuse the same labelled fields as CRM. Public hero/gallery and feature coordination remain distinct. See [shared public components](specs/shared-public-components/spec.md). This is maintenance with no new roadmap business-feature completion.

- Public homepage shell at `/` and staff shell at `/crm`, with separate layouts and shared design tokens and UI primitives.
- Loading, error and not-found handling, responsive foundation navigation and keyboard focus.
- Server-only backend transport and browser `/api/v1` proxy, verified against the Express health endpoint.
- Independent tooling, CI and validation commands. See the [foundation specification](specs/project-foundation/spec.md) for recorded evidence.
- Repository-contained shared documents and mockup. See [documentation organization](specs/documentation-organization/spec.md).
- Project-scoped Next.js runtime inspection through the pinned DevTools MCP connector, verified with the existing Webpack workflow and browser tooling. See the [agent tooling specification](specs/agent-tooling/spec.md).
- Staff sign-in/out, server-verified CRM protection, and Admin/Manager/Agent identities. The login form uses React Hook Form, a frontend Zod schema and locally owned Base Nova field/input primitives while retaining the native Better Auth contract. CRM navigation additionally uses a cookie-presence Proxy gate while account, role-sensitive controls and list results resolve in scoped regions; Express still verifies every protected request. See the [staff authentication and roles specification](specs/staff-authentication-and-roles/spec.md) and [CRM route guard and scoped loading](specs/crm-route-guard-loading/spec.md).
- An optional, development-only Demo access group on `/login` signs into separately pre-provisioned Admin, Manager or Agent demo accounts through the same native auth flow. It requires ignored local configuration, is intentionally omitted from production and test rendering, and creates no accounts or permissions. See the [local demo staff login specification](specs/demo-staff-login/spec.md).
- The current frontend component catalog and role wiring have passed a behavior-preserving reuse and readability review. See the [component reuse review](specs/frontend-component-reuse-review/spec.md).
- The public, login and CRM layouts share the Avenor Properties architectural A mark with live wordmark text; editable public SVG assets and the file-based maroon/ivory favicon are included. See the [agency branding specification](specs/agency-branding/spec.md) for validation status.
- Public discovery uses accessible icon-only Buy/Rent controls in the header/menu and a small Staff sign-in footer link to `/login`. The CRM uses a responsive icon rail/sidebar with in-memory expansion, drawers and shared session feedback. It retains the existing routes, roles and Express authorization boundary. See the [header and sidebar polish specification](specs/header-sidebar-polish/spec.md).
- Poppins is self-hosted for application UI/body text and Lora for public display text and the wordmark. See the [typography specification](specs/typography/spec.md) and [font provenance](src/app/fonts/README.md).
- Staff property inventory, lifecycle and photo workflows; public search, featured listings, listing results and property detail/gallery routes. CRM property details use the authenticated read-only `/crm/properties/[id]` route for every staff role, with Admin/Manager editing at `/crm/properties/[id]/edit`; Agent edit requests redirect to details. Inventory labels keep CRM details, editing and the public `/properties/[id]` listing distinct, and public navigation appears only for published, available properties. Property reads/types/request handling and server-only mutations are separated; business writes use validated Server Actions and CRM inventory results stream independently. The feature is organized into data, public UI, CRM UI and shared presentation/loading modules without changing those workflows. See the [CRM property details specification](specs/crm-property-details/spec.md), [property-management specification](specs/property-management/spec.md), [data/forms refactor specification](specs/frontend-data-and-form-refactor/spec.md) and [property feature organization specification](specs/property-feature-organization/spec.md).
- An explicit, local/demo-only seed command adds 15 fictional labelled listings with generated illustrative images. See the [demo-property-data specification](specs/demo-property-data/spec.md).
- Properties and Leads reuse a verified CRM presentation layer: PageHeader, FilterPanel, typed DataTable<T>, CollectionPagination and labelled ordinary fields. Features retain their data, permission and URL behavior; this is frontend-only maintenance with no API, dependency or roadmap business-feature change. See the [shared CRM components specification](specs/shared-crm-components/spec.md).

Public property inquiries, staff lead creation and role-scoped lead follow-up are implemented. Admin/Manager distribute active-agent assignments; agents only access their current assignments. See the [lead-management specification](specs/lead-management/spec.md) and its [local contract snapshot](docs/contracts/leads.md).

P2-04 is verified: authenticated CRM staff can export filtered leads and properties through the existing same-origin API rewrite, while Admin/Manager can template, preview and atomically import property drafts or New/unassigned/unlinked leads with explicit retry/reload recovery. The shared CSV workflow preserves feature-owned validation, receipt and permission contracts; the backend remains authoritative for live authorization and role-dependent owner columns. The historical [CSV import/export specification](specs/csv-import-export/spec.md) records the export-only slice; [property import](specs/property-import/spec.md) and [lead import](specs/lead-import/spec.md) record the implemented import slices. Duplicate detection remains separate P2-05.

## Verified presentation maintenance

The current presentation-maintenance slice refines the shared CRM staff-account row and property-image loading/failure placeholders without changing authentication, property API, image-delivery or authorization contracts. See the verified [staff account and property image polish specification](specs/account-and-image-polish/spec.md).

The loading and control clarity maintenance keeps the shared Dubai skyline for large route/result regions only, with one 64px skyline per property collection and a 96px LoadingState. Motion-safe SVG spinner feedback with operation text covers pending controls; photo loading uses neutral reserved shapes and unavailable photos remain static. Native selects use decorative logical-end SVG chevrons while retaining native keyboard behavior, and key public/CRM actions have visible labels. It preserves API, dependency, authentication, data, permission and public-404 behavior. See the verified [loading and control clarity specification](specs/loading-and-control-clarity/spec.md). The earlier [consistent loading specification](specs/consistent-loading/spec.md) remains the historical baseline for the superseded action/media presentation.

The [project review remediation](specs/project-review-remediation/spec.md) verifies CRM error recovery, UUID not-found handling, shared media/filter/upload definitions, public-form hydration guards, and the complete browser regression suite. This maintenance preserves API contracts, permissions and roadmap scope.

The [November 5 Phase 1 review remediation](specs/phase-one-review-remediation/spec.md) verifies scoped gallery/inquiry recovery and shortcut-test fixes, with the companion backend implementing signed-only production inquiry ingress and transaction-scoped current-staff validation. Both repository quality gates, the clean serial browser run, exact-data dashboard acceptance and guarded normal runtime pass. Git-delivery acceptance remains open; P1-14/P1-18 remain unchecked.

The [property-management specification](specs/property-management/spec.md) records the historical November 6 remediation for CRM property forms before client readiness. Create and edit form controls remain disabled until their handlers are ready, with browser coverage for delayed JavaScript and normal saves. The related [November 16 route and recovery maintenance](specs/review-recovery-remediation/spec.md) is verified by full frontend/backend quality gates, 30 targeted fresh browser cases and isolated runtime inspection; production secret/media-origin issues remain outside its scope.

## Planned product scope

The [public property pages redesign](specs/public-property-pages-redesign/spec.md) and [implementation plan](docs/superpowers/plans/2026-11-02-public-property-pages-redesign.md) record the delivered frontend-only listings/detail presentation upgrade. Existing backend contracts remain unchanged. Quality checks, focused integration coverage, normal-runtime inspection and visual QA passed, but canonical native-browser 200% zoom remains blocked and is not claimed as verified; no additional roadmap acceptance is checked off.

Viewing management and follow-up tasks are verified. The [agency dashboard](specs/agency-dashboard/spec.md) completes P1-28–P1-30 with an authorized aggregate endpoint, four metrics and two accessible charts. Backend/frontend full checks, the final 16/16 desktop/mobile dashboard suite, runtime inspection and visual QA passed. Every active legacy case passed across two non-clean parallel runs; the feature spec records the timing/sign-in-cache limitation. Reporting beyond this fixed dashboard remains future work. Remaining Phase 3 enhancements remain subject to the roadmap.

The verified [public contact and agent pages specification](specs/public-contact-and-agents/spec.md) records Contact, Our agents, public profiles and the property-independent enquiry flow into the existing CRM. The fictional demo delivery is complete; real-business publication remains an operational content/approval gate.

The 2026-10-27 review remediation keeps the delivered lead/contact and pipeline scope intact while canonicalizing phone whitespace at validation boundaries, preserving the Contact receipt across recovery, making unknown agency mode explicit, and aligning drag announcements with their actual outcome. The affected feature specs record completed focused evidence. The full browser run reported 163 passed, 8 intentional skips and one pointer-cancel test synchronization failure. After correcting the test to wait for settled drop-animation geometry and verify an active drag before Escape, that case passed three consecutive isolated reruns. All 164 applicable browser cases are covered across these runs; a single clean full-suite rerun is not claimed.

Staff authentication, property management, homepage search and featured results, filtered listings, and property detail/gallery are already delivered within the verified baseline above. The roadmap records partial delivery for broader homepage and mobile-layout checklist items; their unchecked status does not make the delivered portions unimplemented.

The verified [cinematic maroon homepage redesign specification](specs/public-homepage-redesign/spec.md) records the replacement homepage composition, public shell treatments and local editorial assets. It verifies only that frontend presentation delivery; it does not complete P1-14 or P1-18. The earlier [Phase 1 public website completion specification](specs/phase-one-public-completion/spec.md) remains authoritative for its broader public regression, responsiveness and inquiry acceptance; both checklist items stay unchecked pending their complete acceptance matrices.

The verified viewing slice adds role-scoped scheduling, calendar and feedback workflows at `/crm/viewings`, `/crm/viewings/new` and `/crm/viewings/[id]`, and a bounded Viewings section on lead details. It persists UTC instants while consistently presenting Dubai time, including overnight end dates. Current lead assignment controls access; booking does not alter the pipeline stage or inquiry property. Its backend-owned contract and frontend snapshot are recorded in [the viewing-management specification](specs/viewing-management/spec.md) and [local contract](docs/contracts/viewings.md).

The verified follow-up-task slice adds `/crm/tasks`, `/crm/tasks/new` and `/crm/tasks/[id]`, plus a bounded Tasks section on lead details. It uses the backend-owned task contract, current lead assignment, UTC persistence with explicit Dubai presentation, safe receipt/version recovery and server-derived overdue state. Backend/frontend quality gates, all task-case evidence across the documented worker/serial reruns, and the final unchanged serial legacy regression passed. See the [follow-up-tasks specification](specs/follow-up-tasks/spec.md) and [local contract](docs/contracts/tasks.md).

The [roadmap](ROADMAP.md) owns checklist IDs and progress. The verified [authentication feature spec](specs/staff-authentication-and-roles/spec.md) covers P1-01 and the identity portion of P1-02; the lead-management feature verifies P1-03–P1-09, P1-20–P1-22 and P1-16.

The auth implementation uses Better Auth 1.7.12's React client in Next.js and native server in Express. SQLite is the only database; Next.js does not run a second auth server or access the database. Provision staff through the backend's trusted operator command; there is no public signup or email-reset flow.

## Architecture and access

- The frontend consumes Express. It must not access the database, import backend source or own business authorization rules.
- Browser reconciliation reads and native Better Auth use `/api/v1`; server reads and business Server Actions use the server-only API transport. Backend origin configuration stays private.
- The backend owns API contracts. Define authenticated cookies, session forwarding and permission behavior in the authentication specs before implementation; navigation or route visibility alone is not authorization.
- Feature specs must define success, loading, empty and failure states, responsive behavior, keyboard access and verifiable acceptance criteria.

## Design direction

Use maroon `#701F35`, warm ivory `#FAF8F5` and charcoal `#252329`, with clear property information, photography and prominent search inspired by Property Finder while retaining the distinct Avenor Properties identity. The public property screens implement this direction. The [selected homepage mockup](docs/design/homepage-maroon-ivory-charcoal.png) remains a visual reference with illustrative branding and listings, rather than a flattened representation of the application.

## Specification and documentation ownership

- This `spec.md`: project purpose, boundaries, design direction and verified-baseline summary.
- [Feature specs](specs/README.md): detailed requirements, contracts, acceptance and evidence; use the existing template.
- [ROADMAP.md](ROADMAP.md): feature progress; [TECH_STACK.md](TECH_STACK.md): installed and deferred tools.
- [README.md](README.md) and [development guide](docs/development.md): setup and operational commands.
- [AGENTS.md](AGENTS.md): contribution instructions.

Keep this overview current as features are verified. Do not duplicate full feature requirements here. If documents disagree, reconcile them before implementation; do not silently override a feature contract. Shared documents use the frontend-first synchronization policy; this project-specific spec is maintained independently of the backend root spec.

The verified [shared-code naming maintenance](specs/shared-code-naming/spec.md) aligns reusable infrastructure and UI names with their actual ownership. All callers use the new module paths directly; business behavior, API contracts, permissions and roadmap completion states are unchanged.

## Validation

Use feature-specific acceptance checks and the repository quality commands documented in [AGENTS.md](AGENTS.md). The auth slice passed frontend and backend quality checks, real desktop/mobile browser coverage, and live SQLite lifecycle checks recorded in its feature specification.
