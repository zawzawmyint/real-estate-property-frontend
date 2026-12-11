"use client";
import { useCrmCopy } from "@/i18n/crm-copy";

import { Link } from "@/i18n/navigation";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { stageLabels } from "../data/input";
import type { DuplicateReview } from "../data/duplicate-types";

export function LeadDuplicateWarning({
  review,
  acknowledged,
  onAcknowledge,
  disabled,
}: {
  review: DuplicateReview;
  acknowledged?: boolean;
  onAcknowledge?: (value: boolean) => void;
  disabled?: boolean;
}) {
  const copy = useCrmCopy();
  if (!review.totalMatches)
    return (
      <p role="status" className="text-sm text-muted-foreground">
        {copy("No matching leads are available to your account.")}
      </p>
    );
  return (
    <Alert role="status" aria-live="polite">
      <AlertDescription>
        <p className="font-semibold">
          {copy("Possible duplicate phone number")}
        </p>
        <p className="mt-2">
          {copy(
            "Other leads using this phone number: {count}. A shared number can represent a separate opportunity.",
            { count: review.totalMatches },
          )}
        </p>
        <ul className="my-3 space-y-2">
          {review.matches.map((match) => (
            <li key={match.id} className="break-words">
              <Link
                className="font-medium underline"
                href={`/crm/leads/${match.id}`}
                aria-label={match.name}
                aria-describedby={`duplicate-${match.id}-new-tab`}
                target="_blank"
                rel="noopener noreferrer"
              >
                {match.name}
                <span id={`duplicate-${match.id}-new-tab`} className="sr-only">
                  {" "}
                  {copy("(opens in a new tab)")}
                </span>
              </Link>
              {" · "}
              <bdi dir="ltr">{match.phone}</bdi>
              {" · "}
              {copy(stageLabels[match.stage])}
              {" · "}
              {match.assignedAgent?.name || copy("Unassigned")}
            </li>
          ))}
        </ul>
        {review.truncated && (
          <p>
            {copy(
              "Showing {shown} of {total} matches. The check includes every accessible match.",
              { shown: review.matches.length, total: review.totalMatches },
            )}
          </p>
        )}
        {onAcknowledge && (
          <label className="mt-4 flex items-start gap-3">
            <input
              type="checkbox"
              className="mt-1 size-4 shrink-0 accent-primary"
              checked={acknowledged ?? false}
              disabled={disabled}
              onChange={(event) => onAcknowledge(event.target.checked)}
            />
            <span>
              {copy("I reviewed the matches and want to save a separate lead.")}
            </span>
          </label>
        )}
      </AlertDescription>
    </Alert>
  );
}
