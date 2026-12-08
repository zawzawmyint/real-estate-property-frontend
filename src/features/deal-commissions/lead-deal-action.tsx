"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { useClientReady } from "@/lib/use-client-ready";
import { lookupDealFromBrowser } from "./queries";
import type { DealByLead } from "./types";
import { commissionsPath, DealLink } from "./presentation";

export function LeadDealAction({
  leadId,
  stage,
  initial,
}: {
  leadId: string;
  stage: string;
  initial: DealByLead | null;
}) {
  const ready = useClientReady();
  const [checked, setChecked] = useState<DealByLead | null | undefined>(
    undefined,
  );
  const [pending, startTransition] = useTransition();
  const lookup = checked === undefined ? initial : checked;

  if (!lookup)
    return (
      <div className="grid gap-1">
        <p role="status" className="text-sm text-muted-foreground">
          Deal status could not be checked.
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
              } catch {
                setChecked(null);
              }
            })
          }
        >
          {pending ? "Checking…" : "Retry deal lookup"}
        </Button>
      </div>
    );

  if (lookup.deal)
    return (
      <DealLink href={`${commissionsPath}/${lookup.deal.id}`}>
        View deal
      </DealLink>
    );
  if (stage === "won")
    return (
      <DealLink
        href={`${commissionsPath}/new?leadId=${leadId}`}
        variant="default"
      >
        Record deal
      </DealLink>
    );
  return null;
}
