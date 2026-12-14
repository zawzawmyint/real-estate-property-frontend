import { describe, expect, it } from "vitest";
import english from "../../messages/en/crm.json";
import arabic from "../../messages/ar/crm.json";
import { createCrmCopy } from "@/i18n/crm-copy";

describe("reviewed CRM copy", () => {
  it("keeps the complete catalog key set in both languages", () => {
    expect(Object.keys(arabic).sort()).toEqual(Object.keys(english).sort());
  });

  it("translates the staff workspace and financial recovery in Arabic", () => {
    const copy = createCrmCopy("ar");
    expect(copy("Commissions")).toBe("العمولات");
    expect(copy("Check saved record")).toMatch(/[\u0600-\u06ff]/);
    expect(
      copy(
        "Your draft is retained below. Compare it with these saved values before saving; Save terms will replace them with your draft.",
      ),
    ).toMatch(/[\u0600-\u06ff]/);
  });

  it("rejects unregistered interface text and preserves the English interface", () => {
    expect(createCrmCopy("en")("Record receipt")).toBe("Record receipt");
    expect(() => createCrmCopy("ar")("Unregistered interface text")).toThrow(
      "Unregistered CRM interface message",
    );
  });
});
