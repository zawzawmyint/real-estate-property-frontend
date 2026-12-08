import "server-only";
import { getBackendOrigin, getStaffRequestHeaders } from "@/lib/api/server";
import { ApiError } from "@/lib/api/transport";
import { dealApiPath, lookupSchema, requestDeal } from "./request";
import type { DealByLead, DealDetail, DealList } from "./types";

async function read<T>(suffix: string) {
  return requestDeal<T>(`${getBackendOrigin()}${dealApiPath}${suffix}`, {
    headers: await getStaffRequestHeaders(),
  });
}

export function getDealList(query: string) {
  return read<DealList>(`?${query}`);
}

export function getDealDetail(id: string) {
  return read<DealDetail>(`/${encodeURIComponent(id)}`);
}

export async function getDealByLead(id: string): Promise<DealByLead> {
  const result = lookupSchema.safeParse(
    await read<unknown>(`/by-lead/${encodeURIComponent(id)}`),
  );
  if (!result.success)
    throw new ApiError(
      502,
      "INVALID_RESPONSE",
      "The current deal could not be verified.",
    );
  return result.data;
}
