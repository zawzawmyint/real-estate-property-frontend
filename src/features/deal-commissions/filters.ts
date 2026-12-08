import { z } from "zod";
import {
  collectionLabels,
  paymentLabels,
  staffIdSchema,
  validCommissionDate,
} from "./input";
import type { DealFilters } from "./types";

export type CommissionSearch = Record<string, string | string[] | undefined>;
const date = z.string().refine(validCommissionDate);
const filterSchema = z
  .object({
    page: z
      .string()
      .regex(/^[1-9]\d{0,9}$/)
      .transform(Number)
      .pipe(z.number().int().max(2_147_483_647))
      .optional(),
    status: z.enum(["active", "void"]).optional(),
    collectionStatus: z
      .enum(
        Object.keys(collectionLabels) as Array<keyof typeof collectionLabels>,
      )
      .optional(),
    paymentStatus: z
      .enum(Object.keys(paymentLabels) as Array<keyof typeof paymentLabels>)
      .optional(),
    closedFrom: date.optional(),
    closedTo: date.optional(),
    agentId: staffIdSchema.optional(),
  })
  .refine(
    (filters) =>
      !filters.closedFrom ||
      !filters.closedTo ||
      filters.closedFrom <= filters.closedTo,
  );

export function parseCommissionFilters(
  search: CommissionSearch,
  manager: boolean,
) {
  const parsed = filterSchema.safeParse({
    ...search,
    agentId: manager ? search.agentId : undefined,
  });
  return parsed.success ? parsed.data : null;
}

export function commissionQuery(filters: DealFilters, page = filters.page) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries({ ...filters, page })) {
    if (value !== undefined && value !== "" && !(key === "page" && value === 1))
      params.set(key, String(value));
  }
  return params.toString();
}
