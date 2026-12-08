"use client";

import { useState, useId } from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { SearchPicker } from "@/features/leads/crm/search-picker";
import { useDirtyForm } from "@/features/leads/crm/use-dirty-form";
import {
  SelectField,
  TextareaField,
  TextField,
} from "@/components/forms/fields";
import { FieldError } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { dubaiDate } from "@/features/viewings/data/calendar";
import {
  decimalLabel,
  formatAed,
  moneyFils,
  shareBps,
  splitCommission,
  termsFieldsSchema,
} from "./input";
import { useCommissionMutation } from "./mutation-flow";
import { BusinessDate, commissionsPath, DealLink, Facts } from "./presentation";
import type { DealIntent, ManagerDeal, SaveCommission } from "./types";
import { getCommissionProperties } from "./queries";

type Values = z.infer<typeof termsFieldsSchema>;
type TermsMode =
  | { kind: "create"; leadId: string; leadVersion: number }
  | { kind: "terms"; deal: ManagerDeal }
  | { kind: "replace"; deal: ManagerDeal; leadVersion: number };

export function DealTermsForm({
  saveCommission,
  mode,
  property,
  agent,
  purpose,
}: {
  saveCommission: SaveCommission;
  mode: TermsMode;
  property?: { id: string; title: string };
  agent?: { id: string; name: string };
  purpose: Values["purpose"];
}) {
  const router = useRouter();
  const id = useId();
  const deal = mode.kind === "create" ? undefined : mode.deal;
  const editExisting = mode.kind === "terms";
  const replacing = mode.kind === "replace";
  const form = useForm<Values>({
    resolver: zodResolver(termsFieldsSchema),
    values: {
      propertyId: property?.id ?? "",
      agentId: agent?.id ?? "",
      purpose,
      dealValue: editExisting ? decimalLabel(mode.deal.dealValueFils) : "",
      commission: editExisting ? decimalLabel(mode.deal.commissionFils) : "",
      agentShare: editExisting ? decimalLabel(mode.deal.agentShareBps) : "",
      closedOn: deal?.closedOn ?? dubaiDate(),
      reason: "",
    },
    resetOptions: { keepDirtyValues: true },
  });
  const [propertyLabel, setPropertyLabel] = useState(property?.title ?? "");
  const [agentLabel, setAgentLabel] = useState(agent?.name ?? "");
  const {
    register,
    control,
    formState: { dirtyFields, errors, isDirty },
    setValue,
    setError,
  } = form;
  const [propertyId, agentId, commission, share] = useWatch({
    control,
    name: ["propertyId", "agentId", "commission", "agentShare"],
  });
  const fils = moneyFils(commission ?? "");
  const bps = shareBps(share ?? "");
  const split = fils && bps ? splitCommission(fils, bps) : undefined;
  const mutation = useCommissionMutation(saveCommission, ({ dealId }) => {
    form.reset(form.getValues());
    router.replace(`${commissionsPath}/${dealId}`);
    router.refresh();
  });
  useDirtyForm(isDirty && !mutation.pending);
  const reviewedTerms = mutation.reviewedTerms;
  const savedTerms =
    reviewedTerms && deal && deal.version >= reviewedTerms.version
      ? deal
      : reviewedTerms;

  const label = replacing
    ? "Create corrected deal"
    : editExisting
      ? "Save terms"
      : "Record deal";
  const cancelHref = deal
    ? `${commissionsPath}/${deal.id}`
    : `/crm/leads/${mode.kind === "create" ? mode.leadId : ""}`;
  return (
    <form
      noValidate
      method="post"
      className="space-y-5"
      aria-busy={mutation.pending}
      onSubmit={(event) => {
        event.preventDefault();
        if (!mutation.acquire()) return;
        const fields = new FormData(event.currentTarget);
        for (const key of [
          "purpose",
          "dealValue",
          "closedOn",
          "commission",
          "agentShare",
          "reason",
        ] as const) {
          const field = fields.get(key);
          if (typeof field === "string")
            setValue(key, field as Values[typeof key], { shouldDirty: true });
        }
        void form.handleSubmit((values) => {
          if (mode.kind === "replace" && !values.reason.trim()) {
            setError(
              "reason",
              { message: "Enter a reason for the corrected deal." },
              { shouldFocus: true },
            );
            mutation.release();
            return;
          }
          const terms = {
            submissionId: crypto.randomUUID(),
            propertyId: values.propertyId,
            agentId: values.agentId,
            purpose: values.purpose,
            dealValueFils: moneyFils(values.dealValue)!,
            closedOn: values.closedOn,
            commissionFils: moneyFils(values.commission)!,
            agentShareBps: shareBps(values.agentShare)!,
          };
          let intent: DealIntent;
          if (mode.kind === "create")
            intent = {
              kind: "create",
              payload: {
                ...terms,
                leadId: mode.leadId,
                expectedLeadVersion: mode.leadVersion,
              },
            };
          else if (mode.kind === "terms")
            intent = {
              kind: "terms",
              dealId: mode.deal.id,
              payload: { ...terms, expectedVersion: mode.deal.version },
            };
          else
            intent = {
              kind: "replace",
              dealId: mode.deal.id,
              payload: {
                ...terms,
                expectedVersion: mode.deal.version,
                expectedLeadVersion: mode.leadVersion,
                reason: values.reason.trim(),
              },
            };
          mutation.perform(intent);
        }, mutation.release)(event);
      }}
    >
      {mutation.feedback}
      {savedTerms && (
        <section
          aria-labelledby={`${id}-saved-terms`}
          className="space-y-4 rounded-lg border border-border bg-muted/40 p-4"
        >
          <div className="space-y-1">
            <h2 id={`${id}-saved-terms`} className="text-sm font-semibold">
              {mutation.reviewReadFailed
                ? "Last checked saved terms"
                : "Current saved terms"}
            </h2>
            {mutation.reviewReadFailed && (
              <p className="text-sm text-muted-foreground">
                The latest check failed. These values are from the last
                successful check.
              </p>
            )}
            <p className="text-sm text-muted-foreground">
              Your draft is retained below. Compare it with these saved values
              before saving; Save terms will replace them with your draft.
            </p>
          </div>
          <Facts
            items={[
              ["Property", savedTerms.property.title],
              ["Recorded agent", savedTerms.agent.name],
              ["Purpose", savedTerms.purpose === "sale" ? "Sale" : "Rental"],
              [
                "Closing date",
                <BusinessDate key="closed" value={savedTerms.closedOn} />,
              ],
              ["Actual deal value", formatAed(savedTerms.dealValueFils)],
              ["Agency commission", formatAed(savedTerms.commissionFils)],
              ["Agent share", `${decimalLabel(savedTerms.agentShareBps)}%`],
              ["Agent entitlement", formatAed(savedTerms.agentEntitlementFils)],
            ]}
          />
        </section>
      )}
      <fieldset
        className="grid min-w-0 items-start gap-5 sm:grid-cols-2"
        disabled={mutation.blocked}
      >
        <div
          className="space-y-2"
          role="group"
          aria-labelledby={`${id}-property`}
          aria-describedby={
            errors.propertyId ? `${id}-property-error` : undefined
          }
        >
          <p id={`${id}-property`} className="text-sm font-semibold">
            Property
          </p>
          <SearchPicker
            kind="property"
            loadOptions={getCommissionProperties}
            value={propertyId}
            currentLabel={
              dirtyFields.propertyId ? propertyLabel : property?.title
            }
            disabled={mutation.blocked}
            onChange={(value, option) => {
              setPropertyLabel(option?.name ?? "");
              setValue("propertyId", value, {
                shouldDirty: true,
                shouldValidate: true,
              });
            }}
          />
          <FieldError id={`${id}-property-error`}>
            {errors.propertyId?.message}
          </FieldError>
        </div>
        <div
          className="space-y-2"
          role="group"
          aria-labelledby={`${id}-agent`}
          aria-describedby={errors.agentId ? `${id}-agent-error` : undefined}
        >
          <p id={`${id}-agent`} className="text-sm font-semibold">
            Recorded agent
          </p>
          <SearchPicker
            kind="agent"
            value={agentId}
            currentLabel={dirtyFields.agentId ? agentLabel : agent?.name}
            disabled={mutation.blocked}
            emptyLabel="No agent selected"
            onChange={(value, option) => {
              setAgentLabel(option?.name ?? "");
              setValue("agentId", value, {
                shouldDirty: true,
                shouldValidate: true,
              });
            }}
          />
          <FieldError id={`${id}-agent-error`}>
            {errors.agentId?.message}
          </FieldError>
        </div>
        <SelectField
          id={`${id}-purpose`}
          label="Purpose"
          {...register("purpose")}
          error={errors.purpose?.message}
        >
          <option value="sale">Sale</option>
          <option value="rent">Rental</option>
        </SelectField>
        <TextField
          id={`${id}-closed`}
          label="Closing date"
          type="date"
          max={dubaiDate()}
          {...register("closedOn")}
          error={errors.closedOn?.message}
        />
        <TextField
          id={`${id}-deal-value`}
          label="Actual deal value (AED)"
          inputMode="decimal"
          maxLength={14}
          {...register("dealValue")}
          error={errors.dealValue?.message}
        />
        <TextField
          id={`${id}-commission`}
          label="Agency commission (AED)"
          inputMode="decimal"
          maxLength={14}
          {...register("commission")}
          error={errors.commission?.message}
        />
        <TextField
          id={`${id}-agent-share`}
          label="Agent share (%)"
          inputMode="decimal"
          maxLength={6}
          {...register("agentShare")}
          error={errors.agentShare?.message}
        />
        {replacing && (
          <TextareaField
            id={`${id}-reason`}
            label="Correction reason"
            fieldClassName="sm:col-span-2"
            rows={3}
            maxLength={500}
            {...register("reason")}
            error={errors.reason?.message}
          />
        )}
      </fieldset>
      {split && (
        <div className="rounded-lg border border-border bg-muted/40 p-4">
          <Facts
            items={[
              ["Agent entitlement preview", formatAed(split.agent)],
              ["Agency retained preview", formatAed(split.agency)],
            ]}
          />
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <SubmitButton
          label={label}
          pendingLabel="Saving deal…"
          pending={mutation.pending}
          disabled={mutation.blocked}
        />
        <DealLink href={cancelHref}>Cancel</DealLink>
      </div>
    </form>
  );
}
