"use client";
import { useCrmCopy } from "@/i18n/crm-copy";

import { Link } from "@/i18n/navigation";
import { Alert, AlertDescription } from "@/components/ui/alert";
import type { ImportDuplicateReview } from "../data/duplicate-types";

export function LeadImportDuplicateWarning({
  review,
  acknowledged,
  onChange,
  disabled,
}: {
  review: ImportDuplicateReview;
  acknowledged: boolean;
  onChange: (value: boolean) => void;
  disabled: boolean;
}) {
  const copy = useCrmCopy();
  if (!review.affectedRows) return null;
  return (
    <Alert role="status" aria-live="polite">
      <AlertDescription>
        <p className="font-semibold">
          {copy("Possible duplicate phone numbers")}
        </p>
        <p className="mt-2">
          {copy(
            "Rows with matching phone numbers: {affected}. Matches with existing leads: {existing}. Matches within this file: {within}. These counts can overlap. Every valid row will create a separate lead.",
            {
              affected: review.affectedRows,
              existing: review.existingMatchRows,
              within: review.withinFileRows,
            },
          )}
        </p>
        <ul className="my-3 max-h-80 space-y-3 overflow-auto break-words">
          {review.warnings.map((warning) => (
            <li key={warning.rowNumber}>
              <p>
                {copy("Row")}
                {warning.rowNumber}: {warning.canonicalPhone}
              </p>
              {warning.existingMatchCount > 0 && (
                <p>
                  {copy("Existing matches: {count}", {
                    count: warning.existingMatchCount,
                  })}{" "}
                  {warning.matches.map((match, index) => (
                    <span key={match.id}>
                      {index > 0 ? ", " : ""}
                      <Link
                        className="underline"
                        href={`/crm/leads/${match.id}`}
                        aria-label={match.name}
                        aria-describedby={`duplicate-${warning.rowNumber}-${match.id}-new-tab`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {match.name}
                        <span
                          id={`duplicate-${warning.rowNumber}-${match.id}-new-tab`}
                          className="sr-only"
                        >
                          {" "}
                          {copy("(opens in a new tab)")}
                        </span>
                      </Link>
                    </span>
                  ))}
                  {warning.existingMatchCount > warning.matches.length
                    ? copy(" (showing {v0})", {
                        v0: String(warning.matches.length),
                      })
                    : ""}
                </p>
              )}
              {warning.sameFileRowCount > 0 && (
                <p>
                  {copy("Also in rows")}
                  {warning.sameFileRowNumbers.join(", ")}
                  {warning.sameFileRowCount > warning.sameFileRowNumbers.length
                    ? copy(" (showing {v0} of {v1})", {
                        v0: String(warning.sameFileRowNumbers.length),
                        v1: String(warning.sameFileRowCount),
                      })
                    : ""}
                  .
                </p>
              )}
            </li>
          ))}
        </ul>
        {review.truncated && (
          <p>
            {copy(
              "Showing {shown} of {total} warning rows. All rows were checked.",
              { shown: review.warnings.length, total: review.warningCount },
            )}
          </p>
        )}
        <label className="mt-4 flex items-start gap-3">
          <input
            type="checkbox"
            className="mt-1 size-4 shrink-0 accent-primary"
            disabled={disabled}
            checked={acknowledged}
            onChange={(event) => onChange(event.target.checked)}
          />
          <span>
            {copy(
              "I reviewed the duplicate phone warnings and want to import every valid row as a separate lead.",
            )}
          </span>
        </label>
      </AlertDescription>
    </Alert>
  );
}
