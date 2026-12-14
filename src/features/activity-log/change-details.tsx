"use client";
import { useCrmCopy } from "@/i18n/crm-copy";

import { useState, useId } from "react";
import { Button } from "@/components/ui/button";
import { auditValue, readable } from "./filters";
import type { AuditEvent } from "./response";

export function ChangeDetails({ changes }: { changes: AuditEvent["changes"] }) {
  const copy = useCrmCopy();
  const [open, setOpen] = useState(false);
  const id = useId();

  return (
    <div>
      <Button
        type="button"
        variant="outline"
        size="sm"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
      >
        {open ? copy("Hide changes") : copy("Show changes")}
      </Button>
      <div
        hidden={!open}
        id={id}
        className="mt-2 max-w-sm whitespace-normal wrap-anywhere"
      >
        {changes.length ? (
          <dl className="grid gap-2">
            {changes.map((change) => (
              <div key={change.field}>
                <dt className="font-semibold">
                  {readable(change.field, copy.locale)}
                </dt>
                <dd>
                  {change.redacted ? (
                    copy("Value hidden")
                  ) : (
                    <>
                      {copy("Before:")}{" "}
                      {auditValue(change.field, change.before, copy.locale)}
                      <br />
                      {copy("After:")}{" "}
                      {auditValue(change.field, change.after, copy.locale)}
                    </>
                  )}
                </dd>
              </div>
            ))}
          </dl>
        ) : (
          <p>{copy("No field changes recorded.")}</p>
        )}
      </div>
    </div>
  );
}
