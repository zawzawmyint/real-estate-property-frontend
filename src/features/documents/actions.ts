"use server";
import { headers } from "next/headers";
import { z } from "zod";
import { PortalError, portalRequest } from "@/features/client-portal/server";
import { documentAuth, readDocuments, validOrigin } from "./server";
import { base, scopeSchema, types, type ReadResult, type Scope } from "./model";

const revision = z.int().positive();
const target = { id: z.uuid(), expectedRevision: revision };
const linkRevision = z.string().trim().min(1).max(200);
const message = z.string().trim().min(1).max(500);
const item = z
  .strictObject({
    type: z.enum(types),
    label: z.string().trim().min(1).max(80).optional(),
  })
  .refine((v) => (v.type === "other") === !!v.label);
const staff = z.discriminatedUnion("action", [
  z.strictObject({
    action: z.literal("request"),
    linkRevision,
    items: z.array(item).min(1).max(10),
    dueDate: z.iso.date().optional(),
    message: message.optional(),
  }),
  z.strictObject({
    action: z.literal(["remind", "cancel"]),
    ...target,
    linkRevision,
  }),
  z.strictObject({ action: z.literal("verify"), ...target }),
  z.strictObject({ action: z.literal("reject"), ...target, reason: message }),
  z.strictObject({
    action: z.literal("share"),
    ...target,
    versionId: z.uuid(),
    linkRevision,
  }),
  z.strictObject({ action: z.literal("withdraw"), ...target }),
]);
const client = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("revoke"), ...target }),
  z.strictObject({
    action: z.literal("reuse"),
    ...target,
    versionId: z.uuid(),
  }),
]);

export async function refreshDocuments(scope: Scope): Promise<ReadResult> {
  const parsed = scopeSchema.safeParse(scope);
  return parsed.success
    ? readDocuments(parsed.data)
    : { status: 400, data: null };
}

export async function changeDocument(
  scope: Scope,
  key: string,
  input: unknown,
): Promise<number> {
  if (!scopeSchema.safeParse(scope).success || !z.uuid().safeParse(key).success)
    return 400;
  const { leadId, actorId } = scope;
  const parsed = (leadId ? staff : client).safeParse(input);
  if (!parsed.success) return 422;
  const op = parsed.data;
  const origin = validOrigin(await headers());
  if (!origin) return 403;
  try {
    const auth = await documentAuth(leadId, actorId);
    if (!auth) return 401;
    const path = base(leadId) + "/";
    const common = { ...auth, Origin: origin, "Idempotency-Key": key };
    if (op.action === "withdraw" || op.action === "revoke") {
      await portalRequest(
        path + (op.action === "withdraw" ? "shares/" : "grants/") + op.id,
        {
          method: "DELETE",
          headers: { ...common, "If-Match": String(op.expectedRevision) },
        },
      );
    } else {
      let suffix = "requests";
      let payload: object;
      if (op.action === "request")
        payload = {
          items: op.items,
          linkRevision: op.linkRevision,
          dueDate: op.dueDate,
          message: op.message,
        };
      else {
        const { id, action, ...fields } = op;
        if (action === "share") suffix = "records/" + id + "/shares";
        else
          suffix +=
            "/" +
            id +
            "/" +
            (action === "reuse"
              ? "submit"
              : action === "verify" || action === "reject"
                ? "review"
                : action);
        payload =
          action === "verify" || action === "reject"
            ? { ...fields, decision: action }
            : fields;
      }
      await portalRequest(path + suffix, {
        method: "POST",
        headers: { ...common, "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    }
    return 200;
  } catch (error) {
    return error instanceof PortalError ? error.status : 0;
  }
}
