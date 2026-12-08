"use server";
import { headers } from "next/headers";
import { z } from "zod";
import { getStaffSession } from "@/lib/auth/server";
import { getStaffRequestHeaders } from "@/lib/api/server";
import {
  clientCookie,
  getClientSession,
  portalRequest,
  PortalError,
} from "./server";
import { tokenSchema } from "./input";
import type { Result, StaffOperation } from "./types";

type Mutation = {
  realm: "client" | "staff";
  managerOnly?: boolean;
  path: string;
  method: "POST" | "PUT" | "DELETE";
  body?: unknown;
  response: z.ZodType;
  timeoutMs?: number;
  expectedClientId?: string;
};
const failed = (code: string, uncertain = false): Result => ({
  ok: false,
  code,
  uncertain,
});
async function mutate(op: Mutation): Promise<Result> {
  let sent = false;
  try {
    const inbound = await headers();
    const origin = inbound.get("origin");
    if (
      !origin ||
      !/^https?:\/\//.test(origin) ||
      new URL(origin).origin !== origin ||
      new URL(origin).host !== inbound.get("host")
    )
      return failed("INVALID_ORIGIN");
    if (op.realm === "client") {
      const client = await getClientSession();
      if (!client) return failed("UNAUTHENTICATED");
      if (op.expectedClientId && client.id !== op.expectedClientId)
        return failed("ACCOUNT_CHANGED");
    } else if (!(await getStaffSession())) return failed("UNAUTHENTICATED");
    if (op.managerOnly && (await getStaffSession())?.role === "agent")
      return failed("FORBIDDEN");
    const auth =
      op.realm === "client"
        ? await clientCookie()
        : await getStaffRequestHeaders();
    if (!auth.Cookie) return failed("UNAUTHENTICATED");
    const init = {
      method: op.method,
      headers: {
        ...auth,
        Origin: origin,
        ...(op.body ? { "Content-Type": "application/json" } : {}),
      },
      body: op.body ? JSON.stringify(op.body) : undefined,
      signal: op.timeoutMs ? AbortSignal.timeout(op.timeoutMs) : undefined,
    };
    sent = true;
    const data = await portalRequest<unknown>(op.path, init);
    return op.response.safeParse(data).success
      ? { ok: true }
      : failed("UNCONFIRMED", true);
  } catch (e) {
    if (e instanceof PortalError)
      return failed(e.code, sent && e.status >= 500);
    return failed("SERVICE_UNAVAILABLE", sent);
  }
}
export async function changeSave(
  id: string,
  saved: boolean,
  clientId: string,
): Promise<Result> {
  if (
    !z.uuid().safeParse(id).success ||
    typeof saved !== "boolean" ||
    !z.string().min(1).safeParse(clientId).success
  )
    return failed("INVALID_INPUT");
  return mutate({
    realm: "client",
    expectedClientId: clientId,
    path: "client/saved-properties/" + id,
    method: saved ? "PUT" : "DELETE",
    response: saved
      ? z.object({ propertyId: z.literal(id), saved: z.literal(true) })
      : z.undefined(),
  });
}
export async function acceptInvitation(token: string): Promise<Result> {
  if (!tokenSchema.safeParse(token).success)
    return failed("INVITATION_INVALID");
  return mutate({
    realm: "client",
    path: "client/invitations/accept",
    method: "POST",
    body: { token },
    response: z.object({ linked: z.literal(true) }),
  });
}
export async function changeLeadConnection(
  leadId: string,
  operation: StaffOperation,
): Promise<Result> {
  const parsed = z
    .discriminatedUnion("kind", [
      z.strictObject({
        kind: z.literal("invite"),
        expectedVersion: z.number().int().positive(),
      }),
      z.strictObject({ kind: z.literal("unlink") }),
      z.strictObject({ kind: z.literal("revoke"), invitationId: z.uuid() }),
    ])
    .safeParse(operation);
  if (!z.uuid().safeParse(leadId).success || !parsed.success)
    return failed("INVALID_INPUT");
  const op = parsed.data;
  const path = "staff/leads/" + leadId + "/";
  if (op.kind === "invite")
    return mutate({
      realm: "staff",
      path: path + "client-invitations",
      method: "POST",
      body: { expectedVersion: op.expectedVersion },
      // SMTP submission can take 30 seconds before the backend activates the invitation.
      timeoutMs: 60_000,
      response: z.object({
        invitationId: z.string().min(1),
        expiresAt: z.string(),
        delivery: z.literal("submitted"),
      }),
    });
  return mutate({
    realm: "staff",
    path:
      path +
      (op.kind === "unlink"
        ? "client-link"
        : "client-invitations/" + op.invitationId),
    method: "DELETE",
    managerOnly: op.kind === "unlink",
    response: z.undefined(),
  });
}
