import type { components } from "@/lib/api/generated/client-portal";
type Schemas = components["schemas"];
export type SavedPage = Schemas["ClientSavedPropertyPage"];
export type SavedIds = Schemas["ClientSavedPropertyIds"];
export type ViewingPage = Schemas["ClientViewingPage"];
export type LinkStatus = Schemas["ClientPortalStatus"];
export type StaffOperation =
  | { kind: "invite"; expectedVersion: number }
  | { kind: "revoke"; invitationId: string }
  | { kind: "unlink" };
export type Result =
  { ok: true } | { ok: false; code: string; uncertain: boolean };
