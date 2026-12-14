"use client";
import { crmValidationMessage, useCrmCopy } from "@/i18n/crm-copy";

import type { UseFormReturn } from "react-hook-form";
import { TextField } from "@/components/forms/fields";
import type { ScheduleFields } from "../data/input";
export function ViewingScheduleFields({
  form,
  disabled,
}: {
  form: UseFormReturn<ScheduleFields>;
  disabled: boolean;
}) {
  const copy = useCrmCopy();
  return (
    <fieldset disabled={disabled} className="grid min-w-0 gap-4 sm:grid-cols-3">
      <legend className="mb-4 text-sm font-semibold">
        {copy("When · Dubai time (UTC+4)")}
      </legend>
      <TextField
        id="viewing-form-date"
        label={copy("Date")}
        type="date"
        {...form.register("date")}
        error={crmValidationMessage(copy, form.formState.errors.date?.message)}
      />
      <TextField
        id="viewing-start"
        label={copy("Start time")}
        type="time"
        {...form.register("start")}
        error={crmValidationMessage(copy, form.formState.errors.start?.message)}
      />
      <TextField
        id="viewing-end"
        label={copy("End time")}
        type="time"
        {...form.register("end")}
        error={crmValidationMessage(copy, form.formState.errors.end?.message)}
        help={copy("An earlier end time means the next day.")}
      />
    </fieldset>
  );
}
