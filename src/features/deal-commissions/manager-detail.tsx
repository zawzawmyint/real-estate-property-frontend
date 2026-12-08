"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useClientReady } from "@/lib/use-client-ready";
import { stageLabels } from "@/features/leads/data/input";
import { FinancialDialog, type FinancialAction } from "./financial-dialog";
import { decimalLabel, formatAed } from "./input";
import {
  BusinessDate,
  CollectionBadge,
  commissionsPath,
  DealLink,
  DealPanel,
  Facts,
  PaymentBadge,
  RecordedDate,
} from "./presentation";
import type { ManagerDeal, SaveCommission } from "./types";

export function ManagerDealDetail({
  deal,
  saveCommission,
}: {
  deal: ManagerDeal;
  saveCommission: SaveCommission;
}) {
  const router = useRouter();
  const ready = useClientReady();
  const [action, setAction] = useState<FinancialAction>();
  const [announcement, setAnnouncement] = useState("");
  const [needsReview, setNeedsReview] = useState(false);
  const [pending, startTransition] = useTransition();
  const active = deal.status === "active";
  const termsEditable = active && deal.entries.length === 0;
  const canVoid = active && deal.collectedFils === 0 && deal.paidFils === 0;
  const canReplace =
    !active && !deal.replacedByDealId && deal.currentLeadStage === "won";
  const detailPath = `${commissionsPath}/${deal.id}`;
  const controlsDisabled = !ready || pending || !!action || needsReview;

  return (
    <div className="space-y-4">
      {needsReview && (
        <Alert>
          <AlertDescription className="space-y-2">
            <p>
              The last change could not be confirmed. Refresh and check the
              financial history before recording another change.
            </p>
            <Button
              variant="outline"
              type="button"
              disabled={pending}
              onClick={() =>
                startTransition(() => {
                  router.refresh();
                  setNeedsReview(false);
                })
              }
            >
              Refresh saved deal
            </Button>
          </AlertDescription>
        </Alert>
      )}
      {deal.currentLeadStage !== "won" && (
        <Alert>
          <AlertDescription>
            This lead is currently {stageLabels[deal.currentLeadStage]}. Its
            recorded commission and payment history remain available.
          </AlertDescription>
        </Alert>
      )}
      {(!active || deal.replacesDealId || deal.replacedByDealId) && (
        <DealPanel
          title="Deal corrections"
          actions={
            canReplace && (
              <DealLink href={`${detailPath}/replacement`} variant="default">
                Create corrected deal
              </DealLink>
            )
          }
        >
          {!active && (
            <p className="text-sm wrap-anywhere">
              <Badge variant="destructive" className="me-2">
                Void
              </Badge>
              {deal.voidReason}
            </p>
          )}
          {!active &&
            !deal.replacedByDealId &&
            deal.currentLeadStage !== "won" && (
              <p className="text-sm text-muted-foreground">
                The lead must be Won before a corrected deal can be created.
              </p>
            )}
          {deal.replacementReason && (
            <p className="text-sm wrap-anywhere">
              Correction reason {deal.replacementReason}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            {deal.replacesDealId && (
              <DealLink href={`${commissionsPath}/${deal.replacesDealId}`}>
                View earlier deal
              </DealLink>
            )}
            {deal.replacedByDealId && (
              <DealLink href={`${commissionsPath}/${deal.replacedByDealId}`}>
                View corrected deal
              </DealLink>
            )}
          </div>
        </DealPanel>
      )}
      <div className="grid min-w-0 items-start gap-4 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <DealPanel
          title="Deal terms"
          actions={
            termsEditable && (
              <DealLink href={`${detailPath}/edit`}>Edit terms</DealLink>
            )
          }
        >
          <Facts
            items={[
              [
                "Lead",
                <Link
                  key="lead"
                  className="text-primary underline underline-offset-4"
                  href={`/crm/leads/${deal.leadId}`}
                >
                  {deal.leadLabel}
                </Link>,
              ],
              [
                "Recorded agent",
                <Link
                  key="agent"
                  className="text-primary underline underline-offset-4"
                  href={`${commissionsPath}?${new URLSearchParams({ agentId: deal.agent.id, status: deal.status })}`}
                >
                  {deal.agent.name}
                </Link>,
              ],
              ["Purpose", deal.purpose === "sale" ? "Sale" : "Rental"],
              [
                "Closing date",
                <BusinessDate key="closing" value={deal.closedOn} />,
              ],
              ["Actual deal value", formatAed(deal.dealValueFils)],
              ["Agent share", `${decimalLabel(deal.agentShareBps)}%`],
              ["Agency commission", formatAed(deal.commissionFils)],
              ["Agency retained", formatAed(deal.agencyRetainedFils)],
            ]}
          />
          {active && !termsEditable && (
            <p className="text-sm text-muted-foreground">
              Terms are locked because this deal has financial history.
            </p>
          )}
        </DealPanel>
        <div className="space-y-4">
          <DealPanel
            title="Agency collection"
            actions={<CollectionBadge value={deal.collectionStatus} />}
          >
            <Facts
              items={[
                ["Collected", formatAed(deal.collectedFils)],
                [
                  "Collection outstanding",
                  formatAed(deal.collectionOutstandingFils),
                ],
              ]}
            />
            {active && deal.collectionOutstandingFils > 0 && (
              <Button
                type="button"
                disabled={controlsDisabled}
                onClick={() => setAction({ kind: "receipt" })}
              >
                Record receipt
              </Button>
            )}
          </DealPanel>
          <DealPanel
            title="Agent payment"
            actions={<PaymentBadge value={deal.paymentStatus} />}
          >
            <Facts
              items={[
                ["Agent entitlement", formatAed(deal.agentEntitlementFils)],
                ["Agent paid", formatAed(deal.paidFils)],
                ["Agent outstanding", formatAed(deal.agentOutstandingFils)],
                ["Available to pay", formatAed(deal.eligiblePayoutFils)],
              ]}
            />
            {active && deal.collectionStatus !== "fully_received" && (
              <p className="text-sm text-muted-foreground">
                Collect the remaining{" "}
                {formatAed(deal.collectionOutstandingFils)} to unlock agent
                payments.
              </p>
            )}
            {active && deal.eligiblePayoutFils > 0 && (
              <Button
                type="button"
                disabled={controlsDisabled}
                onClick={() => setAction({ kind: "payout" })}
              >
                Record agent payment
              </Button>
            )}
          </DealPanel>
        </div>
      </div>
      <DealPanel title="Financial history">
        {deal.entries.length ? (
          <ol className="divide-y divide-border">
            {deal.entries.map((entry) => {
              const voidBlocked = entry.kind === "receipt" && deal.paidFils > 0;
              return (
                <li
                  key={entry.id}
                  className="grid gap-2 py-3 first:pt-0 last:pb-0 sm:grid-cols-[minmax(0,1fr)_auto]"
                >
                  <div className="min-w-0 space-y-1 break-words">
                    <p className="font-medium">
                      {entry.kind === "receipt"
                        ? "Commission receipt"
                        : "Agent payment"}{" "}
                      · {formatAed(entry.amountFils)}
                      {entry.voidedAt && (
                        <Badge variant="outline" className="ms-2">
                          Void
                        </Badge>
                      )}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      <BusinessDate value={entry.occurredOn} /> · Recorded by{" "}
                      {entry.createdBy.name} on{" "}
                      <RecordedDate value={entry.createdAt} />
                    </p>
                    {entry.reference && (
                      <p className="text-sm">Reference {entry.reference}</p>
                    )}
                    {entry.note && (
                      <p className="text-sm whitespace-pre-wrap">
                        {entry.note}
                      </p>
                    )}
                    {entry.voidedAt && (
                      <p className="text-sm text-muted-foreground">
                        Voided {entry.voidedBy && `by ${entry.voidedBy.name} `}
                        on <RecordedDate value={entry.voidedAt} /> ·{" "}
                        {entry.voidReason}
                      </p>
                    )}
                    {active && !entry.voidedAt && voidBlocked && (
                      <p className="text-sm text-muted-foreground">
                        Correct active agent payments before voiding this
                        receipt.
                      </p>
                    )}
                  </div>
                  {active && !entry.voidedAt && !voidBlocked && (
                    <Button
                      type="button"
                      variant="outline"
                      disabled={controlsDisabled}
                      className="w-fit"
                      onClick={() => setAction({ kind: "voidEntry", entry })}
                    >
                      Void entry
                    </Button>
                  )}
                </li>
              );
            })}
          </ol>
        ) : (
          <p className="text-sm text-muted-foreground">
            No receipts or agent payments have been recorded.
          </p>
        )}
      </DealPanel>
      {active && (
        <DealPanel
          title="Void this deal"
          actions={
            canVoid && (
              <Button
                type="button"
                variant="outline"
                disabled={controlsDisabled}
                onClick={() => setAction({ kind: "voidDeal" })}
              >
                Void deal
              </Button>
            )
          }
        >
          <p className="text-sm text-muted-foreground">
            {canVoid
              ? "Use this to correct a deal recorded in error. Its financial history stays available."
              : "A deal can be voided after its active receipt and payment balances are zero."}
          </p>
        </DealPanel>
      )}
      <p role="status" className="sr-only">
        {announcement}
      </p>
      {action && (
        <FinancialDialog
          action={action}
          deal={deal}
          saveCommission={saveCommission}
          onReview={() => {
            setAction(undefined);
            startTransition(() => router.refresh());
          }}
          onClose={(uncertain) => {
            setAction(undefined);
            if (uncertain) setNeedsReview(true);
          }}
          onSaved={(message) => {
            setAction(undefined);
            setAnnouncement(message);
            startTransition(() => router.refresh());
          }}
        />
      )}
    </div>
  );
}
