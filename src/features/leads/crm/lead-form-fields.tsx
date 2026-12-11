"use client";
import { useCrmCopy, crmValidationMessage } from "@/i18n/crm-copy";

import { TextField, SelectField } from "@/components/forms/fields";
import { useWatch, type UseFormReturn } from "react-hook-form";
import { FieldError } from "@/components/ui/field";
import type { LeadFormValues } from "../data/input";
import type { LeadDetail } from "../data/types";
import { SearchPicker } from "./search-picker";
export function LeadSection({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="min-w-0 space-y-5 rounded-xl border border-border bg-card p-5 sm:p-6">
      <div>
        <h2 className="font-semibold">{title}</h2>
        {description && (
          <p className="mt-1 text-sm text-muted-foreground">{description}</p>
        )}
      </div>
      {children}
    </section>
  );
}
export function LeadFormFields({
  form,
  disabled,
  lead,
  manager,
  onPhoneChange,
  onPhoneBlur,
}: {
  form: UseFormReturn<LeadFormValues>;
  disabled: boolean;
  lead?: LeadDetail;
  manager: boolean;
  onPhoneChange?: () => void;
  onPhoneBlur?: () => void;
}) {
  const copy = useCrmCopy();
  const {
    register,
    formState: { errors },
  } = form;
  const propertyId = useWatch({ control: form.control, name: "propertyId" });
  const assignedAgentId = useWatch({
    control: form.control,
    name: "assignedAgentId",
  });
  const purpose = useWatch({ control: form.control, name: "purpose" });
  function input(
    name: "name" | "phone" | "email" | "budget",
    label: string,
    props: Omit<React.ComponentProps<typeof TextField>, "id" | "label"> = {},
  ) {
    return (
      <TextField
        label={copy(label)}
        id={`lead-${name}`}
        {...register(name)}
        disabled={disabled}
        {...props}
        error={crmValidationMessage(copy, errors[name]?.message)}
      />
    );
  }
  return (
    <>
      <LeadSection
        title={copy("Contact details")}
        description={copy(
          "A name and at least one contact method are required.",
        )}
      >
        {input("name", copy("Name"), { autoComplete: "name", maxLength: 120 })}
        <div className="grid gap-5 sm:grid-cols-2">
          {input("phone", copy("Phone"), {
            type: "tel",
            dir: "ltr",
            autoComplete: "tel",
            help: copy(
              "Use a UAE local number, or include + or 00 and the country code for other countries.",
            ),
            onChange: (event) => {
              void register("phone").onChange(event);
              onPhoneChange?.();
            },
            onBlur: (event) => {
              void register("phone").onBlur(event);
              onPhoneBlur?.();
            },
          })}
          {input("email", copy("Email"), {
            type: "email",
            dir: "ltr",
            autoComplete: "email",
            maxLength: 254,
          })}
        </div>
      </LeadSection>
      <LeadSection title={copy("Requirements")}>
        <div className="grid gap-5 sm:grid-cols-2">
          <SelectField
            label={copy("Purpose")}
            id="lead-purpose"
            {...register("purpose")}
            disabled={disabled}
            error={crmValidationMessage(copy, errors.purpose?.message)}
          >
            <option value="sale">{copy("Buy")}</option>
            <option value="rent">{copy("Rent")}</option>
          </SelectField>
          {input(
            "budget",
            purpose === "rent"
              ? copy("Annual budget in AED (optional)")
              : copy("Budget in AED (optional)"),
            { inputMode: "decimal", placeholder: copy("For example: 1500000") },
          )}
        </div>
      </LeadSection>
      <LeadSection
        title={copy("Property")}
        description={copy(
          "Optionally link an available property. Selecting a property sets the matching purpose.",
        )}
      >
        <SearchPicker
          kind="property"
          value={propertyId}
          currentLabel={lead?.property?.title}
          disabled={disabled}
          onChange={(value, option) => {
            form.setValue("propertyId", value, {
              shouldDirty: true,
              shouldValidate: true,
            });
            if (option?.purpose)
              form.setValue("purpose", option.purpose, { shouldDirty: true });
          }}
        />
        {lead?.property && !lead.property.available && (
          <p className="text-sm text-muted-foreground">
            {copy(
              "Previously linked: {title} (unavailable). You may retain this context.",
              { title: lead.property.title },
            )}
          </p>
        )}
        <FieldError>
          {crmValidationMessage(copy, errors.propertyId?.message)}
        </FieldError>
      </LeadSection>
      {!lead && (
        <LeadSection title={copy("Source")}>
          <SelectField
            label={copy("Source")}
            id="lead-source"
            {...register("source")}
            disabled={disabled}
            error={crmValidationMessage(copy, errors.source?.message)}
          >
            <option value="call">{copy("Call")}</option>
            <option value="walk_in">{copy("Walk-in")}</option>
          </SelectField>
        </LeadSection>
      )}
      {!lead && manager && (
        <LeadSection
          title={copy("Assignment")}
          description={copy(
            "Leave unassigned for the inbox, or choose an active agent.",
          )}
        >
          <SearchPicker
            kind="agent"
            value={assignedAgentId}
            disabled={disabled}
            onChange={(value) =>
              form.setValue("assignedAgentId", value, { shouldDirty: true })
            }
          />
        </LeadSection>
      )}
    </>
  );
}
