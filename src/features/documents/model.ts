import type { components } from "@/lib/api/generated/private-document-uploads";
import { z } from "zod";

export const personal = [
  "emirates_id",
  "passport",
  "residence_visa",
  "salary_certificate",
  "bank_statement",
] as const;
export const transaction = ["contract", "receipt", "other"] as const;
export const types = [...personal, ...transaction] as const;
export type Kind = (typeof types)[number];
export type Scope = { actorId: string; leadId?: string };
export function base(leadId?: string) {
  return leadId ? `staff/leads/${leadId}/documents` : "client/documents";
}
export const scopeSchema = z.strictObject({
  actorId: z.string().min(1).max(200),
  leadId: z.uuid().optional(),
});
export const maxBytes = 25 * 1024 * 1024;
export function fileProblem(files: File[]) {
  if (!files.length || files.length > 5) return "count";
  if (
    files.some((f) => !f.size || f.size > 10 * 1024 * 1024) ||
    files.reduce((n, f) => n + f.size, 0) > maxBytes
  )
    return "size";
  if (
    files.some(
      (f) =>
        !(
          (f.type === "application/pdf" && /\.pdf$/i.test(f.name)) ||
          (f.type === "image/jpeg" && /\.jpe?g$/i.test(f.name)) ||
          (f.type === "image/png" && /\.png$/i.test(f.name))
        ),
    )
  )
    return "format";
}
type Schemas = components["schemas"];
export type DocumentFile = Schemas["DocumentFile"];
export type Version = Schemas["DocumentVersion"];
export type Recipient = Pick<
  Schemas["PersonalDocumentGrant"],
  "enquiryLabel" | "agentDisplayName"
>;
export type DocumentRequest = Schemas["StaffDocumentRequest"] &
  Partial<Recipient>;
type LibraryItem = Schemas["PersonalLibraryItem"];
type SharedItem = Schemas["SharedTransactionRecord"];
type RecordItem = Schemas["StaffTransactionRecord"];
export type Snapshot = {
  requests: DocumentRequest[];
  library: LibraryItem[];
  records: RecordItem[];
  eligibleDealId?: string | null;
  shared: SharedItem[];
  linkRevision: string | null;
  clientName: string | null;
  writable: boolean;
  verified: number;
  required: number;
};
export type ReadResult =
  { data: Snapshot; status: 200 } | { data: null; status: number };
