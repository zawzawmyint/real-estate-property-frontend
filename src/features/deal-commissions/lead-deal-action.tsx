"use client";
import { useCrmCopy } from "@/i18n/crm-copy";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api/transport";
import { useClientReady } from "@/lib/use-client-ready";
import { lookupDealFromBrowser } from "./queries";
import type { DealByLead } from "./types";
import { CommissionRequestId, commissionsPath, DealLink } from "./presentation";

export function LeadDealAction({
  leadId,
  stage,
  initial,
}: {
  leadId: string;
  stage: string;
  initial: DealByLead | null;
}) {
  const copy = useCrmCopy();
  const ready = useClientReady();
  const [checked, setChecked] = useState<DealByLead | null | undefined>(
    undefined,
  );
  const [requestId, setRequestId] = useState<string>();
  const [pending, startTransition] = useTransition();
  const lookup = checked === undefined ? initial : checked;

  if (!lookup)
    return (
      <div className="grid gap-1">
        <p role="status" className="text-sm text-muted-foreground">
          {copy("Deal status could not be checked.")}{" "}
          <CommissionRequestId value={requestId} />
        </p>
        <Button
          type="button"
          variant="outline"
          disabled={!ready || pending}
          className="w-fit"
          onClick={() =>
            startTransition(async () => {
              try {
                setChecked(await lookupDealFromBrowser(leadId));
              } catch (error) {
                setRequestId(
                  error instanceof ApiError ? error.requestId : undefined,
                );
                setChecked(null);
              }
            })
          }
        >
          {pending ? copy("Checking…") : copy("Retry deal lookup")}
        </Button>
      </div>
    );

  if (lookup.deal)
    return (
      <DealLink href={`${commissionsPath}/${lookup.deal.id}`}>
        {copy("View deal")}
      </DealLink>
    );
  if (stage === "won")
    return (
      <DealLink
        href={`${commissionsPath}/new?leadId=${leadId}`}
        variant="default"
      >
        {copy("Record deal")}
      </DealLink>
    );
  return null;
}
