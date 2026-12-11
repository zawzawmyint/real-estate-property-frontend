"use client";
import { useLocaleNavigationGuard } from "@/i18n/locale-navigation-guard";
import { useCrmCopy } from "@/i18n/crm-copy";

import { useId } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { SubmitButton } from "@/components/ui/submit-button";
import { TextareaField, TextField } from "@/components/forms/fields";
import { dubaiDate } from "@/features/viewings/data/calendar";
import {
  entryFieldsSchema,
  formatAed,
  moneyFils,
  reasonFieldsSchema,
} from "./input";
import { useCommissionMutation } from "./mutation-flow";
import type { DealEntry, ManagerDeal, SaveCommission } from "./types";

export type FinancialAction =
  | { kind: "receipt" | "payout" | "voidDeal" }
  | { kind: "voidEntry"; entry: DealEntry };

type SharedProps = {
  deal: ManagerDeal;
  saveCommission: SaveCommission;
  onSaved: (notice: string) => void;
  onClose: (reviewRequired: boolean) => void;
  onReview: () => void;
};

export function FinancialDialog({
  action,
  ...props
}: SharedProps & { action: FinancialAction }) {
  if (action.kind === "receipt" || action.kind === "payout")
    return <EntryDialog kind={action.kind} {...props} />;
  return (
    <VoidDialog
      entry={action.kind === "voidEntry" ? action.entry : undefined}
      {...props}
    />
  );
}

function EntryDialog({
  deal,
  saveCommission,
  kind,
  onSaved,
  onClose,
  onReview,
}: SharedProps & { kind: "receipt" | "payout" }) {
  const copy = useCrmCopy();
  const { locale } = copy;
  const id = useId();
  const isPayout = kind === "payout";
  const label = isPayout
    ? copy("Record agent payment")
    : copy("Record receipt");
  const maximum = isPayout
    ? deal.eligiblePayoutFils
    : deal.collectionOutstandingFils;
  const firstDate = isPayout
    ? deal.entries.reduce(
        (latest, entry) =>
          entry.kind === "receipt" &&
          !entry.voidedAt &&
          entry.occurredOn > latest
            ? entry.occurredOn
            : latest,
        deal.closedOn,
      )
    : deal.closedOn;
  const form = useForm({
    resolver: zodResolver(entryFieldsSchema),
    defaultValues: {
      amount: "",
      occurredOn: dubaiDate(),
      reference: "",
      note: "",
    },
  });
  const {
    register,
    formState: { errors, isDirty, isSubmitting, isValidating },
  } = form;
  const mutation = useCommissionMutation(
    saveCommission,
    () =>
      onSaved(
        isPayout
          ? copy("Agent payment recorded.")
          : copy("Commission receipt recorded."),
      ),
    onReview,
  );
  useLocaleNavigationGuard({
    dirty: isDirty,
    pending: isSubmitting || isValidating,
  });
  const dialogProps = {
    open: true,
    onOpenChange: (open: boolean) => {
      if (!open && !mutation.closeBlocked) onClose(mutation.needsReview);
    },
  };

  return (
    <Dialog {...dialogProps}>
      <DialogContent
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg"
        showCloseButton={!mutation.closeBlocked}
      >
        <DialogHeader>
          <DialogTitle>{label}</DialogTitle>
          <DialogDescription>
            {isPayout
              ? copy("Record a payment already made to the agent.")
              : copy("Record commission the agency has already received.")}{" "}
            {copy("Available amount: {v0}.", {
              v0: formatAed(maximum, locale),
            })}
          </DialogDescription>
        </DialogHeader>
        <form
          noValidate
          method="post"
          className="space-y-4"
          aria-busy={mutation.pending}
          onSubmit={(event) => {
            event.preventDefault();
            if (!mutation.acquire()) return;
            const fields = new FormData(event.currentTarget);
            for (const key of [
              "amount",
              "occurredOn",
              "reference",
              "note",
            ] as const) {
              const value = fields.get(key);
              if (typeof value === "string") form.setValue(key, value);
            }
            void form.handleSubmit((values) => {
              const amountFils = moneyFils(values.amount)!;
              if (amountFils > maximum || values.occurredOn < firstDate) {
                if (amountFils > maximum)
                  form.setError(
                    "amount",
                    {
                      message: copy("Enter {v0} or less.", {
                        v0: formatAed(maximum, locale),
                      }),
                    },
                    { shouldFocus: true },
                  );
                else
                  form.setError(
                    "occurredOn",
                    {
                      message: isPayout
                        ? copy(
                            "Use the date collection was completed or a later date.",
                          )
                        : copy("Use the closing date or a later date."),
                    },
                    { shouldFocus: true },
                  );
                mutation.release();
                return;
              }
              mutation.perform({
                kind,
                dealId: deal.id,
                payload: {
                  submissionId: crypto.randomUUID(),
                  expectedVersion: deal.version,
                  amountFils,
                  occurredOn: values.occurredOn,
                  ...(values.reference.trim()
                    ? { reference: values.reference.trim() }
                    : {}),
                  ...(values.note.trim() ? { note: values.note.trim() } : {}),
                },
              });
            }, mutation.release)(event);
          }}
        >
          {mutation.feedback}
          <fieldset
            disabled={mutation.blocked}
            className="grid min-w-0 gap-3 sm:grid-cols-2"
          >
            <TextField
              id={`${id}-amount`}
              label={copy("Amount (AED)")}
              dir="ltr"
              inputMode="decimal"
              maxLength={14}
              {...register("amount")}
              error={copy(errors.amount?.message ?? "") || undefined}
            />
            <TextField
              id={`${id}-date`}
              label={isPayout ? copy("Payment date") : copy("Receipt date")}
              type="date"
              min={firstDate}
              max={dubaiDate()}
              {...register("occurredOn")}
              error={copy(errors.occurredOn?.message ?? "") || undefined}
            />
            <TextField
              id={`${id}-reference`}
              label={copy("Reference (optional)")}
              maxLength={120}
              fieldClassName="sm:col-span-2"
              {...register("reference")}
              error={copy(errors.reference?.message ?? "") || undefined}
            />
            <TextareaField
              id={`${id}-note`}
              label={copy("Note (optional)")}
              rows={2}
              maxLength={500}
              fieldClassName="sm:col-span-2"
              {...register("note")}
              error={copy(errors.note?.message ?? "") || undefined}
            />
          </fieldset>
          <DialogFooter className="mt-5">
            <DialogClose
              render={
                <Button variant="outline" disabled={mutation.closeBlocked} />
              }
            >
              {mutation.needsReview
                ? copy("Close and review later")
                : copy("Cancel")}
            </DialogClose>
            <SubmitButton
              pending={mutation.pending}
              disabled={mutation.blocked}
              label={isPayout ? copy("Record payment") : copy("Record receipt")}
              pendingLabel={copy("Recording…")}
            />
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function VoidDialog({
  deal,
  saveCommission,
  entry,
  onSaved,
  onClose,
  onReview,
}: SharedProps & { entry?: DealEntry }) {
  const copy = useCrmCopy();
  const { locale } = copy;
  const id = useId();
  const label = entry ? copy("Void entry") : copy("Void deal");
  const description = entry
    ? copy("Void the {v0} of {v1}. The original entry stays in the history.", {
        v0: entry.kind === "receipt" ? copy("receipt") : copy("agent payment"),
        v1: formatAed(entry.amountFils, locale),
      })
    : copy(
        "Void the deal for {v0} with agency commission of {v1}. Its terms and history stay available.",
        {
          v0: `\u2068${deal.property.title}\u2069`,
          v1: formatAed(deal.commissionFils, locale),
        },
      );
  const form = useForm({
    resolver: zodResolver(reasonFieldsSchema),
    defaultValues: { reason: "" },
  });
  const mutation = useCommissionMutation(
    saveCommission,
    () => onSaved(entry ? copy("Entry voided.") : copy("Deal voided.")),
    onReview,
  );
  const { isDirty, isSubmitting, isValidating } = form.formState;
  useLocaleNavigationGuard({
    dirty: isDirty,
    pending: isSubmitting || isValidating,
  });

  return (
    <AlertDialog
      open
      onOpenChange={(open) => {
        if (!open && !mutation.closeBlocked) onClose(mutation.needsReview);
      }}
    >
      <AlertDialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto data-[size=default]:max-w-[calc(100%-2rem)] sm:data-[size=default]:max-w-sm">
        <AlertDialogHeader>
          <AlertDialogTitle>{label}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <form
          noValidate
          method="post"
          className="space-y-4"
          aria-busy={mutation.pending}
          onSubmit={(event) => {
            event.preventDefault();
            if (!mutation.acquire()) return;
            const value = new FormData(event.currentTarget).get("reason");
            if (typeof value === "string") form.setValue("reason", value);
            void form.handleSubmit(({ reason }) => {
              const payload = {
                submissionId: crypto.randomUUID(),
                expectedVersion: deal.version,
                reason,
              };
              mutation.perform(
                entry
                  ? {
                      kind: "voidEntry",
                      dealId: deal.id,
                      entryId: entry.id,
                      payload,
                    }
                  : { kind: "voidDeal", dealId: deal.id, payload },
              );
            }, mutation.release)(event);
          }}
        >
          {mutation.feedback}
          <TextareaField
            id={`${id}-reason`}
            label={copy("Reason")}
            rows={3}
            maxLength={500}
            disabled={mutation.blocked}
            {...form.register("reason")}
            error={
              copy(form.formState.errors.reason?.message ?? "") || undefined
            }
          />
          <AlertDialogFooter className="mt-5">
            <AlertDialogCancel disabled={mutation.closeBlocked}>
              {mutation.needsReview
                ? copy("Close and review later")
                : copy("Cancel")}
            </AlertDialogCancel>
            <SubmitButton
              pending={mutation.pending}
              disabled={mutation.blocked}
              label={
                entry ? copy("Confirm void entry") : copy("Confirm void deal")
              }
              pendingLabel={copy("Voiding…")}
            />
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}
