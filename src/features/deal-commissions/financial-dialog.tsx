"use client";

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
  onClose: (uncertain?: boolean) => void;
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
  const id = useId();
  const isPayout = kind === "payout";
  const label = isPayout ? "Record agent payment" : "Record receipt";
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
    formState: { errors },
  } = form;
  const mutation = useCommissionMutation(
    saveCommission,
    () =>
      onSaved(
        isPayout ? "Agent payment recorded." : "Commission receipt recorded.",
      ),
    onReview,
  );
  const dialogProps = {
    open: true,
    onOpenChange: (open: boolean) => {
      if (!open && !mutation.closeBlocked) onClose(mutation.uncertain);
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
              ? "Record a payment already made to the agent."
              : "Record commission the agency has already received."}{" "}
            Available amount {formatAed(maximum)}.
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
                    { message: `Enter ${formatAed(maximum)} or less.` },
                    { shouldFocus: true },
                  );
                else
                  form.setError(
                    "occurredOn",
                    {
                      message: isPayout
                        ? "Use the date collection was completed or a later date."
                        : "Use the closing date or a later date.",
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
              label="Amount (AED)"
              inputMode="decimal"
              maxLength={14}
              {...register("amount")}
              error={errors.amount?.message}
            />
            <TextField
              id={`${id}-date`}
              label={isPayout ? "Payment date" : "Receipt date"}
              type="date"
              min={firstDate}
              max={dubaiDate()}
              {...register("occurredOn")}
              error={errors.occurredOn?.message}
            />
            <TextField
              id={`${id}-reference`}
              label="Reference (optional)"
              maxLength={120}
              fieldClassName="sm:col-span-2"
              {...register("reference")}
              error={errors.reference?.message}
            />
            <TextareaField
              id={`${id}-note`}
              label="Note (optional)"
              rows={2}
              maxLength={500}
              fieldClassName="sm:col-span-2"
              {...register("note")}
              error={errors.note?.message}
            />
          </fieldset>
          <DialogFooter className="mt-5">
            <DialogClose
              render={
                <Button variant="outline" disabled={mutation.closeBlocked} />
              }
            >
              {mutation.uncertain ? "Close and review later" : "Cancel"}
            </DialogClose>
            <SubmitButton
              pending={mutation.pending}
              disabled={mutation.blocked}
              label={isPayout ? "Record payment" : "Record receipt"}
              pendingLabel="Recording…"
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
  const id = useId();
  const label = entry ? "Void entry" : "Void deal";
  const description = entry
    ? `Void the ${entry.kind === "receipt" ? "receipt" : "agent payment"} of ${formatAed(entry.amountFils)}. The original entry stays in the history.`
    : `Void the deal for ${deal.property.title} with agency commission of ${formatAed(deal.commissionFils)}. Its terms and history stay available.`;
  const form = useForm({
    resolver: zodResolver(reasonFieldsSchema),
    defaultValues: { reason: "" },
  });
  const mutation = useCommissionMutation(
    saveCommission,
    () => onSaved(entry ? "Entry voided." : "Deal voided."),
    onReview,
  );

  return (
    <AlertDialog
      open
      onOpenChange={(open) => {
        if (!open && !mutation.closeBlocked) onClose(mutation.uncertain);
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
            label="Reason"
            rows={3}
            maxLength={500}
            disabled={mutation.blocked}
            {...form.register("reason")}
            error={form.formState.errors.reason?.message}
          />
          <AlertDialogFooter className="mt-5">
            <AlertDialogCancel disabled={mutation.closeBlocked}>
              {mutation.uncertain ? "Close and review later" : "Cancel"}
            </AlertDialogCancel>
            <SubmitButton
              pending={mutation.pending}
              disabled={mutation.blocked}
              label={`Confirm ${label.toLowerCase()}`}
              pendingLabel="Voiding…"
            />
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}
