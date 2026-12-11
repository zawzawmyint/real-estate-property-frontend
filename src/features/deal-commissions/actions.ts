import "server-only";

import { headers } from "next/headers";
import { getStaffSession } from "@/lib/auth/server";
import { getBackendOrigin, getStaffRequestHeaders } from "@/lib/api/server";
import { ApiError } from "@/lib/api/transport";
import { intentSchema } from "./input";
import {
  dealApiPath,
  receiptSchema,
  replacementReceiptSchema,
  requestDeal,
} from "./request";
import type { DealIntent, DealResult } from "./types";

const suffixes = {
  terms: "",
  receipt: "/receipts",
  payout: "/payouts",
  voidDeal: "/void",
  replace: "/replacement",
};

function actionError(
  code: string,
  message: string,
  status: number,
  uncertain = false,
  requestId?: string,
): DealResult {
  return {
    ok: false,
    error: {
      code,
      message,
      status,
      ...(uncertain ? { uncertain } : {}),
      ...(requestId ? { requestId } : {}),
    },
  };
}

function validOrigin(origin: string | null): origin is string {
  if (!origin || !/^https?:\/\//.test(origin)) return false;
  try {
    return new URL(origin).origin === origin;
  } catch {
    return false;
  }
}

// The browser renders this action for one staff identity. An account can change
// in another tab between form display and dispatch.
export async function mutateCommission(
  renderedStaffId: string,
  submitted: DealIntent,
): Promise<DealResult> {
  let dispatched = false;

  try {
    const staff = await getStaffSession();
    if (!staff)
      return actionError(
        "UNAUTHENTICATED",
        "Your session has expired. Sign in again to continue.",
        401,
      );
    if (staff.id !== renderedStaffId)
      return actionError(
        "SESSION_CHANGED",
        "Your staff session changed. Reload the page before continuing.",
        403,
      );
    if (staff.role !== "manager" && staff.role !== "admin")
      return actionError(
        "FORBIDDEN",
        "Your account cannot change commission records.",
        403,
      );

    const parsed = intentSchema.safeParse(submitted);
    if (!parsed.success)
      return actionError(
        "VALIDATION_ERROR",
        "Check the commission details and try again.",
        400,
      );
    const intent = parsed.data;
    const auth = await getStaffRequestHeaders();
    const origin = (await headers()).get("origin");
    if (!auth.Cookie)
      return actionError(
        "UNAUTHENTICATED",
        "Your session has expired. Sign in again to continue.",
        401,
      );
    if (!validOrigin(origin))
      return actionError(
        "INVALID_ORIGIN",
        "Reload the page before continuing.",
        403,
      );

    const suffix =
      intent.kind === "create"
        ? ""
        : intent.kind === "voidEntry"
          ? `/${intent.dealId}/entries/${intent.entryId}/void`
          : `/${intent.dealId}${suffixes[intent.kind]}`;
    const url = `${getBackendOrigin()}${dealApiPath}${suffix}`;

    dispatched = true;
    const body = await requestDeal<unknown>(url, {
      method: intent.kind === "terms" ? "PATCH" : "POST",
      headers: {
        Cookie: auth.Cookie,
        Origin: origin,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(intent.payload),
    });
    const receipt = (
      intent.kind === "replace" ? replacementReceiptSchema : receiptSchema
    ).safeParse(body);
    if (!receipt.success)
      return actionError(
        "INVALID_RESPONSE",
        "The result could not be confirmed.",
        502,
        true,
      );
    return { ok: true, data: receipt.data };
  } catch (error) {
    if (error instanceof ApiError)
      return actionError(
        error.code,
        error.message,
        error.status,
        dispatched && (error.status === 0 || error.status >= 500),
        error.requestId,
      );
    return actionError(
      "SERVICE_UNAVAILABLE",
      "The commission service is temporarily unavailable.",
      503,
      dispatched,
    );
  }
}
