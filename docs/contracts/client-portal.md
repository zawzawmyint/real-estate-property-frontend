# Client portal contract mirror

Status: Locally verified on 2026-11-30. The backend repository owns the authoritative narrative and OpenAPI contract. This mirror and [OpenAPI snapshot](client-portal.openapi.yaml) are frontend-local integration references; [generated declarations](../../src/lib/api/generated/client-portal.d.ts) are derived through the API pipeline and must not be hand-edited.

## Access and transport

Client business routes require a live, verified client session. Staff routes require the existing live staff session and current lead access. Identity always comes from the selected session, not from caller-supplied IDs. All portal responses are `Cache-Control: no-store`; mutations require the configured application Origin and strict bounded input. Client and staff cookies, signing secrets and identity tables are separate.

Native client authentication is limited to the implemented Better Auth endpoints under `/api/v1/client-auth`. The client realm supports registration, email/password sign-in/sign-out, session read, verification email send/verify, password-reset request and reset. Verification does not establish a session. Email links use fragments on the application origin; the native verification GET is the single exception that receives a query token after browser capture. The frontend relay accepts only the fixed verification callback and forwards only its trusted redirect/error response.

## Business endpoints

- `GET /api/v1/public/client-portal` returns the enablement capability. When disabled, portal entry points and optional controls remain unavailable.
- `GET /api/v1/client/saved-properties/state` returns at most 200 saved property IDs, including unavailable saved relations, with no property details or query parameters. Optional public Save controls use this projection rather than a collection-page scan.
- `GET /api/v1/client/saved-properties` returns a page of the current client's saves. `PUT` and `DELETE /api/v1/client/saved-properties/:propertyId` are idempotent save/remove operations. New saves require a published, available listing; the maximum is 200. Unavailable records return only their saved metadata and can be removed.
- `GET /api/v1/client/viewings` returns only linked-lead viewing snapshots: property title, nullable location/public URL, UTC times and scheduled/completed/cancelled status. It supports disjoint `upcoming` and `history` pages. It contains no lead/contact, staff, feedback, task or CRM data and has no client viewing-write endpoint.
- `POST /api/v1/client/invitations/accept` accepts an opaque invitation token only for the matching verified client and only after explicit UI confirmation. Invalid, stale, wrong-account, revoked and competing claims receive the generic invalid-invitation result. Replay is safe only while the original link exists.
- `GET /api/v1/staff/leads/:leadId/client-portal`, `POST /api/v1/staff/leads/:leadId/client-invitations`, `DELETE /api/v1/staff/leads/:leadId/client-invitations/:invitationId` and `DELETE /api/v1/staff/leads/:leadId/client-link` provide CRM status and controls. Agents act only on assigned leads; Managers/Admins operate agency-wide, and only Managers/Admins unlink.

See the [client portal feature specification](../../specs/client-portal/spec.md) for UX behavior and local verification evidence. Production activation, a normal-database migration, live SMTP/inbox verification and deployment are separate operations.
