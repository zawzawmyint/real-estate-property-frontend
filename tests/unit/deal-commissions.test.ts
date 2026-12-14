import { expect, it } from "vitest";
import { commissionErrorMessage } from "@/features/deal-commissions/error-message";
import { parseCommissionFilters } from "@/features/deal-commissions/filters";
import {
  moneyFils,
  shareBps,
  formatAed,
  splitCommission,
  commissionDate,
  formatCommissionDate,
  formatShare,
} from "@/features/deal-commissions/input";

it("parses AED and percent without floating-point or loose coercion", () => {
  expect(moneyFils("20000.00")).toBe(2000000);
  expect(moneyFils("0.01")).toBe(1);
  expect(moneyFils("10000000000.00")).toBe(1000000000000);
  for (const value of [
    "0",
    "1.001",
    "1e3",
    "-1",
    "20,000",
    "10000000000.01",
    "",
  ])
    expect(moneyFils(value)).toBeNull();
  expect(shareBps("50")).toBe(5000);
  expect(shareBps("100.01")).toBeNull();
  expect(shareBps("0.01")).toBe(1);
});

it("rounds entitlement half up and formats list totals beyond Number range", () => {
  expect(splitCommission(1, 5000)).toEqual({ agent: 1, agency: 0 });
  expect(splitCommission(2000000, 5000)).toEqual({
    agent: 1000000,
    agency: 1000000,
  });
  expect(splitCommission(999999995001, 9999)).toEqual({
    agent: 999899995001,
    agency: 100000000,
  });
  expect(formatAed("900719925474099312345")).toBe(
    "AED 9,007,199,254,740,993,123.45",
  );
});

it("permits real business dates through today in Dubai", () => {
  const instant = new Date("2026-12-07T20:00:00Z");
  expect(commissionDate("2026-12-08", instant)).toBe(true);
  expect(commissionDate("2026-12-09", instant)).toBe(false);
  expect(commissionDate("2026-11-31", instant)).toBe(false);
});

it("rejects year zero for either commission filter date", () => {
  expect(parseCommissionFilters({ closedFrom: "0000-01-01" }, true)).toBeNull();
  expect(parseCommissionFilters({ closedTo: "0000-12-31" }, true)).toBeNull();
});

it("accepts real closing date filters in the future", () => {
  expect(
    parseCommissionFilters({ closedTo: "9999-12-31" }, true),
  ).toMatchObject({
    closedTo: "9999-12-31",
  });
});

it("normalizes Arabic-Indic and Persian digits without accepting grouped input", () => {
  expect(moneyFils("٢٠٠٠٠٫٠١")).toBe(2000001);
  expect(shareBps("۵۰٫۲۵")).toBe(5025);
  expect(moneyFils("٢٠٬٠٠٠")).toBeNull();
  expect(moneyFils("٠٫٠٠١")).toBeNull();
});

it("formats Arabic commissions with exact Latin digits and the Dubai Gregorian date", () => {
  expect(formatAed("900719925474099312345", "ar")).toContain(
    "9,007,199,254,740,993,123.45",
  );
  expect(formatShare(5025, "ar")).toContain("50.25");
  expect(formatCommissionDate("2026-12-07T20:00:00Z", "ar", true)).toContain(
    "8",
  );
});

it("selects commission feedback by code and never uses response prose", () => {
  const copy = Object.assign((source: string) => `translated: ${source}`, {
    locale: "ar" as const,
  });
  expect(
    commissionErrorMessage(copy, { code: "CONFLICT", message: "unknown" }),
  ).toBe("translated: The record changed. Refresh and try again.");
  expect(
    commissionErrorMessage(copy, { code: "API_ERROR", message: "unknown" }),
  ).toBe("translated: The commission request could not be completed.");
});
