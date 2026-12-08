import { ApiError } from "@/lib/api/transport";
import { dealApiPath, lookupSchema, requestDeal } from "./request";
import type { DealByLead, DealDetail } from "./types";
import { requestProperty } from "@/features/properties/data/request";
import type {
  PropertyList,
  StaffProperty,
} from "@/features/properties/data/types";

export async function lookupDealFromBrowser(
  leadId: string,
  signal?: AbortSignal,
): Promise<DealByLead> {
  const result = lookupSchema.safeParse(
    await requestDeal<unknown>(
      `${dealApiPath}/by-lead/${encodeURIComponent(leadId)}`,
      { signal },
    ),
  );
  if (!result.success)
    throw new ApiError(
      502,
      "INVALID_RESPONSE",
      "The current deal could not be verified.",
    );
  return result.data;
}

export function readDealFromBrowser(dealId: string) {
  return requestDeal<DealDetail>(
    `${dealApiPath}/${encodeURIComponent(dealId)}`,
  );
}

export async function getCommissionProperties(
  query: string,
  page: number,
  signal: AbortSignal,
) {
  const params = new URLSearchParams({ page: String(page), pageSize: "12" });
  if (query.trim()) params.set("q", query.trim());
  const result = await requestProperty<PropertyList<StaffProperty>>(
    `/api/v1/staff/properties?${params}`,
    { signal },
  );
  return {
    ...result,
    items: result.items.map((item) => ({
      id: item.id,
      name: item.title,
      purpose: item.purpose,
    })),
  };
}
