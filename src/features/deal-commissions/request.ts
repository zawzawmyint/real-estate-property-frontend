import { ApiError } from "@/lib/api/transport";
import { z } from "zod";

export const dealApiPath = "/api/v1/staff/deals";
const errorSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    requestId: z.string().optional(),
  }),
});
export const lookupSchema = z.object({
  deal: z
    .object({
      id: z.uuid(),
      version: z.number().int().positive(),
      status: z.enum(["active", "void"]),
    })
    .nullable(),
});
export const receiptSchema = z.object({
  dealId: z.uuid(),
  version: z.number().int().positive(),
  entryId: z.uuid().optional(),
});
export const replacementReceiptSchema = receiptSchema.extend({
  replacesDealId: z.uuid(),
  sourceVersion: z.number().int().positive(),
});

export async function requestDeal<T>(
  url: string,
  init: RequestInit = {},
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      cache: "no-store",
      credentials: "same-origin",
      signal: init.signal ?? AbortSignal.timeout(15000),
      headers: { Accept: "application/json", ...init.headers },
    });
  } catch {
    throw new ApiError(
      0,
      "NETWORK_ERROR",
      "The commission service could not be reached.",
    );
  }

  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const parsed = errorSchema.safeParse(body);
    const error = parsed.success ? parsed.data.error : undefined;
    throw new ApiError(
      response.status,
      error?.code ?? "API_ERROR",
      response.status >= 500
        ? "The commission service is temporarily unavailable."
        : response.status === 401
          ? "Your session has expired. Sign in again to continue."
          : response.status === 403
            ? "Your account does not have permission for this action."
            : error?.message?.trim() ||
              "The commission request could not be completed.",
      error?.requestId,
    );
  }

  if (!body || typeof body !== "object" || Array.isArray(body))
    throw new ApiError(
      502,
      "INVALID_RESPONSE",
      "The commission response could not be confirmed.",
    );
  return body as T;
}
