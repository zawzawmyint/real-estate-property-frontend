import { describe, expect, it } from "vitest";
import { patchPropertySchema } from "@/features/properties/data/action-input";
import {
  propertyFormSchema,
  toPropertyInput,
  toPropertyPatch,
} from "@/features/properties/data/input";
import { propertyContent } from "@/features/properties/shared/property-content";
import { safePortalReturn } from "@/features/client-portal/input";

describe("bilingual live property text", () => {
  it("uses Arabic independently for each translated field", () => {
    expect(propertyContent("English title", "عنوان عربي", "ar")).toEqual({
      text: "عنوان عربي",
      lang: "ar",
      dir: "rtl",
    });
    expect(propertyContent("English description", null, "ar")).toEqual({
      text: "English description",
      lang: "en",
      dir: "ltr",
    });
    expect(propertyContent("English title", "عنوان عربي", "en").text).toBe(
      "English title",
    );
  });
});

describe("localized portal return paths", () => {
  it("canonicalizes allowed locale prefixes before locale-aware navigation", () => {
    expect(safePortalReturn("/ar/portal/viewings")).toBe("/portal/viewings");
    expect(safePortalReturn("/en/properties")).toBe("/properties");
    expect(
      safePortalReturn("/ar/properties/3b5eafcb-f748-4e8e-9d11-22dd82ae0e4c"),
    ).toBe("/properties/3b5eafcb-f748-4e8e-9d11-22dd82ae0e4c");
  });

  it("rejects encoded, external, API and token destinations", () => {
    for (const value of [
      "/ar//outside.test",
      "//outside.test",
      "/ar/%2f%2foutside.test",
      "/ar/api/v1/client/auth",
      "/ar/portal/reset-password#token=example",
    ]) {
      expect(safePortalReturn(value)).toBe("/portal/saved-properties");
    }
  });
});

it("retains unrelated translations on patch and allows an explicit clear", () => {
  const baseline = { titleAr: "منزل", descriptionAr: "وصف العقار" };
  const values = propertyFormSchema.parse({
    title: "Bilingual home",
    purpose: "sale",
    titleAr: "  منزل  ",
    descriptionAr: "  وصف العقار  ",
    price: "۰٫۲۹",
    bedrooms: "٠",
  });
  expect(toPropertyInput(values)).toMatchObject({
    titleAr: "منزل",
    descriptionAr: "وصف العقار",
    priceFils: 29,
    bedrooms: 0,
  });
  expect(
    toPropertyPatch({ ...values, city: "Dubai" }, baseline),
  ).not.toHaveProperty("titleAr");
  expect(toPropertyPatch({ ...values, titleAr: "" }, baseline)).toMatchObject({
    titleAr: null,
  });
  expect(patchPropertySchema.safeParse({ titleAr: " " }).success).toBe(false);
});
