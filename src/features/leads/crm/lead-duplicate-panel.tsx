"use client";
import { leadErrorMessage } from "../data/error-message";
import { useCrmCopy } from "@/i18n/crm-copy";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { checkLeadDuplicates } from "../data/duplicate-actions";
import type { DuplicateReview } from "../data/duplicate-types";
import { LeadDuplicateWarning } from "./lead-duplicate-warning";

export function LeadDuplicatePanel({
  id,
  phone,
  count,
  disabled,
}: {
  id: string;
  phone: string | null;
  count: number;
  disabled: boolean;
}) {
  const copy = useCrmCopy();
  const [review, setReview] = useState<DuplicateReview>();
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();
  if (!phone) return null;
  return (
    <section className="space-y-3 rounded-xl border border-border bg-card p-5 sm:p-6">
      <h2 className="font-semibold">{copy("Phone duplicate review")}</h2>
      <p className="text-sm text-muted-foreground">
        {count > 0
          ? copy(
              "{count, plural, one {# possible match is available to your account.} other {# possible matches are available to your account.}}",
              { count },
            )
          : copy("Check this phone number to review accessible matches. ")}
        {copy("Older phone numbers may need correction before matching.")}
      </p>
      <Button
        type="button"
        variant="outline"
        disabled={disabled || pending}
        onClick={() =>
          startTransition(async () => {
            setMessage("");
            const result = await checkLeadDuplicates({
              phone,
              excludeLeadId: id,
            });
            if (result.ok) setReview(result.data);
            else {
              setReview(undefined);
              setMessage(
                result.error.code === "VALIDATION_ERROR"
                  ? copy(
                      "Correct this legacy phone number to a UAE local number or an international number with a country code before checking matches.",
                    )
                  : leadErrorMessage(copy, result.error),
              );
            }
          })
        }
      >
        {pending ? copy("Checking matches…") : copy("Review matching leads")}
      </Button>
      <p role="status" className="text-sm">
        {message}
      </p>
      {review && <LeadDuplicateWarning review={review} />}
    </section>
  );
}
