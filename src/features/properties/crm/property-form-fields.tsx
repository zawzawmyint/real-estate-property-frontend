"use client";
import { useTranslations } from "next-intl";
import {
  TextField,
  SelectField,
  TextareaField,
} from "@/components/forms/fields";

import type { UseFormReturn } from "react-hook-form";
import type { z } from "zod";
import { NativeSelectOption } from "@/components/ui/native-select";
import { Field, FieldLabel } from "@/components/ui/field";
import { PropertyFormSection } from "./property-form-section";
import {
  propertyTypes,
  type propertyFormSchema,
  type PropertyFormValues,
} from "../data/input";

export function PropertyFormFields({
  form,
  pending,
  disabled,
}: {
  form: UseFormReturn<
    z.input<typeof propertyFormSchema>,
    unknown,
    PropertyFormValues
  >;
  pending: boolean;
  disabled: boolean;
}) {
  const {
    register,
    formState: { errors },
  } = form;
  const t = useTranslations("public.propertyFields");
  const p = useTranslations("public.property");

  const feedback = useTranslations("public.propertyForm");

  function field(
    key: Exclude<keyof PropertyFormValues, "featured">,
    multiline = false,
  ) {
    const properties = {
      ...register(key),
      id: `property-${key}`,
      readOnly: pending,
      dir: key.endsWith("Ar")
        ? "rtl"
        : key === "title" || key === "description"
          ? "ltr"
          : undefined,
      maxLength:
        key === "description" || key === "descriptionAr"
          ? 10000
          : key === "title" || key === "titleAr"
            ? 160
            : key === "ownerPhone"
              ? 40
              : 120,
    };

    const common = {
      ...properties,
      label: t(key),
      error: propertyFieldError(t, feedback, key, errors[key]?.message),
      help:
        key === "price"
          ? t("priceHelp")
          : key === "bedrooms"
            ? t("studioHelp")
            : undefined,
    };
    return multiline ? (
      <TextareaField key={key} {...common} rows={6} />
    ) : (
      <TextField
        key={key}
        {...common}
        inputMode={
          ["price", "areaSqft"].includes(key)
            ? "decimal"
            : ["bedrooms", "bathrooms"].includes(key)
              ? "numeric"
              : undefined
        }
      />
    );
  }

  return (
    <fieldset disabled={disabled} className="min-w-0 space-y-6">
      <PropertyFormSection title={t("basics")}>
        <div className="space-y-5">
          <div
            className="space-y-5"
            role="group"
            aria-labelledby="property-english-heading"
          >
            <p id="property-english-heading" className="text-sm font-semibold">
              {t("basicEnglish")}
            </p>
            {field("title")}
            {field("description", true)}
          </div>
          <div
            className="space-y-5"
            role="group"
            aria-labelledby="property-arabic-heading"
          >
            <p id="property-arabic-heading" className="text-sm font-semibold">
              {t("basicArabic")}
            </p>
            {field("titleAr")}
            {field("descriptionAr", true)}
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <SelectField
              label={t("purpose")}
              {...register("purpose")}
              id="property-purpose"
              error={propertyFieldError(
                t,
                feedback,
                "purpose",
                errors.purpose?.message,
              )}
            >
              <NativeSelectOption value="sale">{t("buy")}</NativeSelectOption>
              <NativeSelectOption value="rent">{t("rent")}</NativeSelectOption>
            </SelectField>
            <SelectField
              label={t("type")}
              {...register("type")}
              id="property-type"
              className="w-full"
              error={propertyFieldError(
                t,
                feedback,
                "type",
                errors.type?.message,
              )}
            >
              <NativeSelectOption value="">
                {t("chooseType")}
              </NativeSelectOption>
              {propertyTypes.map((type) => (
                <NativeSelectOption key={type} value={type}>
                  {p(type)}
                </NativeSelectOption>
              ))}
            </SelectField>
          </div>
          <Field>
            <FieldLabel htmlFor="property-featured">
              <input
                {...register("featured")}
                id="property-featured"
                type="checkbox"
                className="size-5 accent-primary"
              />{" "}
              {t("featured")}
            </FieldLabel>
            <p className="text-xs text-muted-foreground">{t("featuredHelp")}</p>
          </Field>
        </div>
      </PropertyFormSection>
      <PropertyFormSection title={t("facts")}>
        <div className="grid gap-5 sm:grid-cols-2">
          {field("price")}
          {field("areaSqft")}
          {field("bedrooms")}
          {field("bathrooms")}
        </div>
      </PropertyFormSection>
      <PropertyFormSection title={t("location")}>
        <div className="grid gap-5 sm:grid-cols-2">
          {field("city")}
          {field("community")}
        </div>
      </PropertyFormSection>
      <PropertyFormSection title={t("owner")}>
        <p className="mb-5 text-sm text-muted-foreground">{t("ownerHelp")}</p>
        <div className="grid gap-5 sm:grid-cols-2">
          {field("ownerName")}
          {field("ownerPhone")}
        </div>
      </PropertyFormSection>
    </fieldset>
  );
}

const validation = {
  title: "validationTitle",
  titleAr: "validationTitleAr",
  description: "validationDescription",
  descriptionAr: "validationDescription",
  price: "validationNumber",
  areaSqft: "validationNumber",
  bedrooms: "validationRooms",
  bathrooms: "validationRooms",
  ownerPhone: "validationPhone",
} satisfies Partial<Record<keyof PropertyFormValues, string>>;

export function propertyFieldError(
  t: (key: string) => string,
  feedback: (key: "fieldRequired") => string,
  field: keyof PropertyFormValues,
  message?: string,
) {
  if (!message) return undefined;
  if (message === "requiredToPublish") return feedback("fieldRequired");
  return t(validation[field as keyof typeof validation] ?? "validation");
}
