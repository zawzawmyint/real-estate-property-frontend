"use client";
import { useLocaleNavigationGuard } from "@/i18n/locale-navigation-guard";
import { useCrmCopy } from "@/i18n/crm-copy";

import { useCallback, useState, useId } from "react";
import { useRouter } from "@/i18n/navigation";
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
  formatShare,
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
  const copy = useCrmCopy();
  const { locale } = copy;
  const router = useRouter();
  const id = useId();
  const loadProperties = useCallback(
    (query: string, page: number, signal: AbortSignal) =>
      getCommissionProperties(query, page, signal, locale),
    [locale],
  );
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
    formState: { dirtyFields, errors, isDirty, isSubmitting, isValidating },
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
  useLocaleNavigationGuard({
    dirty: isDirty,
    pending: isSubmitting || isValidating,
  });
  const reviewedTerms = mutation.reviewedTerms;
  const savedTerms =
    reviewedTerms && deal && deal.version >= reviewedTerms.version
      ? deal
      : reviewedTerms;

  const label = replacing
    ? copy("Create corrected deal")
    : editExisting
      ? copy("Save terms")
      : copy("Record deal");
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
              { message: copy("Enter a reason for the corrected deal.") },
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
                ? copy("Last checked saved terms")
                : copy("Current saved terms")}
            </h2>
            {mutation.reviewReadFailed && (
              <p className="text-sm text-muted-foreground">
                {copy(
                  "The latest check failed. These values are from the last successful check.",
                )}
              </p>
            )}
            <p className="text-sm text-muted-foreground">
              {copy(
                "Your draft is retained below. Compare it with these saved values before saving; Save terms will replace them with your draft.",
              )}
            </p>
          </div>
          <Facts
            items={[
              [
                copy("Property"),
                <bdi key="property">{savedTerms.property.title}</bdi>,
              ],
              [
                copy("Recorded agent"),
                <bdi key="agent">{savedTerms.agent.name}</bdi>,
              ],
              [
                copy("Purpose"),
                savedTerms.purpose === "sale" ? copy("Sale") : copy("Rental"),
              ],
              [
                copy("Closing date"),
                <BusinessDate key="closed" value={savedTerms.closedOn} />,
              ],
              [
                copy("Actual deal value"),
                formatAed(savedTerms.dealValueFils, locale),
              ],
              [
                copy("Agency commission"),
                formatAed(savedTerms.commissionFils, locale),
              ],
              [
                copy("Agent share"),
                formatShare(savedTerms.agentShareBps, locale),
              ],
              [
                copy("Agent entitlement"),
                formatAed(savedTerms.agentEntitlementFils, locale),
              ],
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
            {copy("Property")}
          </p>
          <SearchPicker
            kind="property"
            loadOptions={loadProperties}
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
            {copy(errors.propertyId?.message ?? "")}
          </FieldError>
        </div>
        <div
          className="space-y-2"
          role="group"
          aria-labelledby={`${id}-agent`}
          aria-describedby={errors.agentId ? `${id}-agent-error` : undefined}
        >
          <p id={`${id}-agent`} className="text-sm font-semibold">
            {copy("Recorded agent")}
          </p>
          <SearchPicker
            kind="agent"
            value={agentId}
            currentLabel={dirtyFields.agentId ? agentLabel : agent?.name}
            disabled={mutation.blocked}
            emptyLabel={copy("No agent selected")}
            onChange={(value, option) => {
              setAgentLabel(option?.name ?? "");
              setValue("agentId", value, {
                shouldDirty: true,
                shouldValidate: true,
              });
            }}
          />
          <FieldError id={`${id}-agent-error`}>
            {copy(errors.agentId?.message ?? "")}
          </FieldError>
        </div>
        <SelectField
          id={`${id}-purpose`}
          label={copy("Purpose")}
          {...register("purpose")}
          error={copy(errors.purpose?.message ?? "") || undefined}
        >
          <option value="sale">{copy("Sale")}</option>
          <option value="rent">{copy("Rental")}</option>
        </SelectField>
        <TextField
          id={`${id}-closed`}
          label={copy("Closing date")}
          type="date"
          max={dubaiDate()}
          {...register("closedOn")}
          error={copy(errors.closedOn?.message ?? "") || undefined}
        />
        <TextField
          id={`${id}-deal-value`}
          label={copy("Actual deal value (AED)")}
          dir="ltr"
          inputMode="decimal"
          maxLength={14}
          {...register("dealValue")}
          error={copy(errors.dealValue?.message ?? "") || undefined}
        />
        <TextField
          id={`${id}-commission`}
          label={copy("Agency commission (AED)")}
          dir="ltr"
          inputMode="decimal"
          maxLength={14}
          {...register("commission")}
          error={copy(errors.commission?.message ?? "") || undefined}
        />
        <TextField
          id={`${id}-agent-share`}
          label={copy("Agent share (%)")}
          dir="ltr"
          inputMode="decimal"
          maxLength={6}
          {...register("agentShare")}
          error={copy(errors.agentShare?.message ?? "") || undefined}
        />
        {replacing && (
          <TextareaField
            id={`${id}-reason`}
            label={copy("Correction reason")}
            fieldClassName="sm:col-span-2"
            rows={3}
            maxLength={500}
            {...register("reason")}
            error={copy(errors.reason?.message ?? "") || undefined}
          />
        )}
      </fieldset>
      {split && (
        <div className="rounded-lg border border-border bg-muted/40 p-4">
          <Facts
            items={[
              [
                copy("Agent entitlement preview"),
                formatAed(split.agent, locale),
              ],
              [
                copy("Agency retained preview"),
                formatAed(split.agency, locale),
              ],
            ]}
          />
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <SubmitButton
          label={label}
          pendingLabel={copy("Saving deal…")}
          pending={mutation.pending}
          disabled={mutation.blocked}
        />
        <DealLink href={cancelHref}>{copy("Cancel")}</DealLink>
      </div>
    </form>
  );
}
