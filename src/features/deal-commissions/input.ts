import { normalizeNumericInput } from "@/i18n/numbers";
import { z } from "zod";
import { dubaiDate, validDate } from "@/features/viewings/data/calendar";

const maximumFils = 1_000_000_000_000;

function decimalUnits(value: string, maximum: number) {
  const match = /^(\d{1,11})(?:\.(\d{1,2}))?$/.exec(
    normalizeNumericInput(value).trim(),
  );
  if (!match) return null;
  const units =
    Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
  return units >= 1 && units <= maximum ? units : null;
}

export function moneyFils(value: string) {
  return decimalUnits(value, maximumFils);
}

export function shareBps(value: string) {
  return decimalUnits(value, 10_000);
}

export function decimalLabel(units: number) {
  return `${Math.floor(units / 100)}.${String(units % 100).padStart(2, "0")}`;
}

export function formatAed(fils: string | number, locale = "en") {
  const amount = BigInt(fils);
  if (locale === "ar") {
    const fraction = (amount % 100n).toString().padStart(2, "0");
    return new Intl.NumberFormat("ar-AE", {
      style: "currency",
      currency: "AED",
      numberingSystem: "latn",
    })
      .formatToParts(amount / 100n)
      .map((part) => (part.type === "fraction" ? fraction : part.value))
      .join("");
  }
  return `AED ${(amount / 100n).toLocaleString("en-GB")}.${String(amount % 100n).padStart(2, "0")}`;
}

export function formatShare(bps: number, locale: string) {
  return new Intl.NumberFormat(locale, {
    style: "percent",
    numberingSystem: "latn",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(bps / 10000);
}

export function splitCommission(fils: number, bps: number) {
  const agent = Number((BigInt(fils) * BigInt(bps) + 5000n) / 10000n);
  return { agent, agency: fils - agent };
}

export function formatCommissionDate(
  value: string,
  locale: string,
  recorded = false,
) {
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-AE" : "en-GB", {
    calendar: "gregory",
    numberingSystem: "latn",
    timeZone: "Asia/Dubai",
    ...(recorded
      ? { dateStyle: "medium", timeStyle: "short" }
      : { day: "numeric", month: "short", year: "numeric" }),
  }).format(new Date(value));
}

export function validCommissionDate(value: string) {
  return validDate(value) && value >= "0001-01-01";
}

export function commissionDate(value: string, now?: Date) {
  return validCommissionDate(value) && value <= dubaiDate(now);
}

export const collectionLabels = {
  not_received: "Not received",
  partially_received: "Partially received",
  fully_received: "Fully received",
} as const;

export const paymentLabels = {
  awaiting_collection: "Awaiting collection",
  ready_to_pay: "Ready to pay",
  partially_paid: "Partially paid",
  fully_paid: "Fully paid",
} as const;

export const staffIdSchema = z.string().trim().min(1).max(200);
const date = z
  .string()
  .refine(
    (value) => commissionDate(value),
    "Enter a valid date through today in Dubai.",
  );
const money = z.number().int().min(1).max(maximumFils);
const submissionId = z.uuid();
const version = z.number().int().min(1).max(2_147_483_647);
const reason = z
  .string()
  .trim()
  .min(1, "Enter a reason.")
  .max(500, "Enter up to 500 characters.");
const versioned = { submissionId, expectedVersion: version };
const terms = {
  propertyId: z.uuid(),
  agentId: staffIdSchema,
  purpose: z.enum(["sale", "rent"]),
  dealValueFils: money,
  closedOn: date,
  commissionFils: money,
  agentShareBps: z.number().int().min(1).max(10_000),
};
const entry = z.strictObject({
  ...versioned,
  amountFils: money,
  occurredOn: date,
  reference: z.string().trim().min(1).max(120).optional(),
  note: z.string().trim().min(1).max(500).optional(),
});
const voidInput = z.strictObject({ ...versioned, reason });
const dealId = z.uuid();
export const intentSchema = z.discriminatedUnion("kind", [
  z.strictObject({
    kind: z.literal("create"),
    payload: z.strictObject({
      submissionId,
      leadId: z.uuid(),
      expectedLeadVersion: version,
      ...terms,
    }),
  }),
  z.strictObject({
    kind: z.literal("terms"),
    dealId,
    payload: z.strictObject({ ...versioned, ...terms }),
  }),
  z.strictObject({ kind: z.literal("receipt"), dealId, payload: entry }),
  z.strictObject({ kind: z.literal("payout"), dealId, payload: entry }),
  z.strictObject({
    kind: z.literal("voidEntry"),
    dealId,
    entryId: z.uuid(),
    payload: voidInput,
  }),
  z.strictObject({ kind: z.literal("voidDeal"), dealId, payload: voidInput }),
  z.strictObject({
    kind: z.literal("replace"),
    dealId,
    payload: z.strictObject({
      ...versioned,
      expectedLeadVersion: version,
      reason,
      ...terms,
    }),
  }),
]);

const moneyText = z
  .string()
  .refine(
    (value) => moneyFils(value) !== null,
    "Enter a positive AED amount with up to two decimal places.",
  );
export const termsFieldsSchema = z
  .object({
    propertyId: z.uuid({ error: "Choose a property." }),
    agentId: z
      .string()
      .refine(
        (value) => staffIdSchema.safeParse(value).success,
        "Choose an agent.",
      ),
    purpose: z.enum(["sale", "rent"], { error: "Choose a deal purpose." }),
    dealValue: moneyText,
    closedOn: date,
    commission: moneyText,
    agentShare: z
      .string()
      .refine(
        (value) => shareBps(value) !== null,
        "Enter a percentage from 0.01 to 100.",
      ),
    reason: z.string().max(500, "Enter up to 500 characters."),
  })
  .refine(
    (values) => {
      const fils = moneyFils(values.commission);
      const bps = shareBps(values.agentShare);
      return (
        fils === null || bps === null || splitCommission(fils, bps).agent > 0
      );
    },
    {
      path: ["agentShare"],
      message: "The agent share must round to at least AED 0.01.",
    },
  );

export const entryFieldsSchema = z.object({
  amount: moneyText,
  occurredOn: date,
  reference: z.string().max(120, "Enter up to 120 characters."),
  note: z.string().max(500, "Enter up to 500 characters."),
});
export const reasonFieldsSchema = z.object({ reason });
