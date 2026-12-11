"use client";
import { useLocaleNavigationGuard } from "@/i18n/locale-navigation-guard";
import { useCrmCopy } from "@/i18n/crm-copy";

import { useState, useTransition } from "react";
import { Link } from "@/i18n/navigation";
import { useRouter } from "@/i18n/navigation";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useClientReady } from "@/lib/use-client-ready";
import { stageLabels } from "@/features/leads/data/input";
import { FinancialDialog, type FinancialAction } from "./financial-dialog";
import { formatCommissionDate, formatShare, formatAed } from "./input";
import {
  BusinessDate,
  CollectionBadge,
  commissionsPath,
  DealLink,
  DealPanel,
  Facts,
  PaymentBadge,
} from "./presentation";
import type { ManagerDeal, SaveCommission } from "./types";

function isolate(value: string) {
  return `\u2068${value}\u2069`;
}

export function ManagerDealDetail({
  deal,
  saveCommission,
}: {
  deal: ManagerDeal;
  saveCommission: SaveCommission;
}) {
  const copy = useCrmCopy();
  const { locale } = copy;
  const router = useRouter();
  const ready = useClientReady();
  const [action, setAction] = useState<FinancialAction>();
  const [announcement, setAnnouncement] = useState("");
  const [needsReview, setNeedsReview] = useState(false);
  const [pending, startTransition] = useTransition();
  useLocaleNavigationGuard({ pending, uncertain: needsReview });
  const active = deal.status === "active";
  const termsEditable = active && deal.entries.length === 0;
  const canVoid = active && deal.collectedFils === 0 && deal.paidFils === 0;
  const canReplace =
    !active && !deal.replacedByDealId && deal.currentLeadStage === "won";
  const detailPath = `${commissionsPath}/${deal.id}`;
  const recordedDate = (value: string) =>
    copy("{v0} Dubai", { v0: formatCommissionDate(value, locale, true) });
  const controlsDisabled = !ready || pending || !!action || needsReview;

  return (
    <div className="space-y-4">
      {needsReview && (
        <Alert>
          <AlertDescription className="space-y-2">
            <p>
              {copy(
                "The last change could not be confirmed. Refresh and check the financial history before recording another change.",
              )}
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
              {copy("Refresh saved deal")}
            </Button>
          </AlertDescription>
        </Alert>
      )}
      {deal.currentLeadStage !== "won" && (
        <Alert>
          <AlertDescription>
            {copy(
              "This lead is currently {v0}. Its recorded commission and payment history remain available.",
              { v0: copy(stageLabels[deal.currentLeadStage]) },
            )}
          </AlertDescription>
        </Alert>
      )}
      {(!active || deal.replacesDealId || deal.replacedByDealId) && (
        <DealPanel
          title={copy("Deal corrections")}
          actions={
            canReplace && (
              <DealLink href={`${detailPath}/replacement`} variant="default">
                {copy("Create corrected deal")}
              </DealLink>
            )
          }
        >
          {!active && (
            <p className="text-sm wrap-anywhere">
              <Badge variant="destructive" className="me-2">
                {copy("Void")}
              </Badge>
              {deal.voidReason}
            </p>
          )}
          {!active &&
            !deal.replacedByDealId &&
            deal.currentLeadStage !== "won" && (
              <p className="text-sm text-muted-foreground">
                {copy(
                  "The lead must be Won before a corrected deal can be created.",
                )}
              </p>
            )}
          {deal.replacementReason && (
            <p className="text-sm wrap-anywhere">
              {copy("Correction reason")} · <bdi>{deal.replacementReason}</bdi>
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            {deal.replacesDealId && (
              <DealLink href={`${commissionsPath}/${deal.replacesDealId}`}>
                {copy("View earlier deal")}
              </DealLink>
            )}
            {deal.replacedByDealId && (
              <DealLink href={`${commissionsPath}/${deal.replacedByDealId}`}>
                {copy("View corrected deal")}
              </DealLink>
            )}
          </div>
        </DealPanel>
      )}
      <div className="grid min-w-0 items-start gap-4 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <DealPanel
          title={copy("Deal terms")}
          actions={
            termsEditable && (
              <DealLink href={`${detailPath}/edit`}>
                {copy("Edit terms")}
              </DealLink>
            )
          }
        >
          <Facts
            items={[
              [
                copy("Lead"),
                <Link
                  key="lead"
                  className="text-primary underline underline-offset-4"
                  href={`/crm/leads/${deal.leadId}`}
                >
                  <bdi>{deal.leadLabel}</bdi>
                </Link>,
              ],
              [
                copy("Recorded agent"),
                <Link
                  key="agent"
                  className="text-primary underline underline-offset-4"
                  href={`${commissionsPath}?${new URLSearchParams({ agentId: deal.agent.id, status: deal.status })}`}
                >
                  <bdi>{deal.agent.name}</bdi>
                </Link>,
              ],
              [
                copy("Purpose"),
                deal.purpose === "sale" ? copy("Sale") : copy("Rental"),
              ],
              [
                copy("Closing date"),
                <BusinessDate key="closing" value={deal.closedOn} />,
              ],
              [
                copy("Actual deal value"),
                formatAed(deal.dealValueFils, locale),
              ],
              [copy("Agent share"), formatShare(deal.agentShareBps, locale)],
              [
                copy("Agency commission"),
                formatAed(deal.commissionFils, locale),
              ],
              [
                copy("Agency retained"),
                formatAed(deal.agencyRetainedFils, locale),
              ],
            ]}
          />
          {active && !termsEditable && (
            <p className="text-sm text-muted-foreground">
              {copy(
                "Terms are locked because this deal has financial history.",
              )}
            </p>
          )}
        </DealPanel>
        <div className="space-y-4">
          <DealPanel
            title={copy("Agency collection")}
            actions={<CollectionBadge value={deal.collectionStatus} />}
          >
            <Facts
              items={[
                [copy("Collected"), formatAed(deal.collectedFils, locale)],
                [
                  copy("Collection outstanding"),
                  formatAed(deal.collectionOutstandingFils, locale),
                ],
              ]}
            />
            {active && deal.collectionOutstandingFils > 0 && (
              <Button
                type="button"
                disabled={controlsDisabled}
                onClick={() => setAction({ kind: "receipt" })}
              >
                {copy("Record receipt")}
              </Button>
            )}
          </DealPanel>
          <DealPanel
            title={copy("Agent payment")}
            actions={<PaymentBadge value={deal.paymentStatus} />}
          >
            <Facts
              items={[
                [
                  copy("Agent entitlement"),
                  formatAed(deal.agentEntitlementFils, locale),
                ],
                [copy("Agent paid"), formatAed(deal.paidFils, locale)],
                [
                  copy("Agent outstanding"),
                  formatAed(deal.agentOutstandingFils, locale),
                ],
                [
                  copy("Available to pay"),
                  formatAed(deal.eligiblePayoutFils, locale),
                ],
              ]}
            />
            {active && deal.collectionStatus !== "fully_received" && (
              <p className="text-sm text-muted-foreground">
                {copy("Collect the remaining {v0} to unlock agent payments.", {
                  v0: formatAed(deal.collectionOutstandingFils, locale),
                })}
              </p>
            )}
            {active && deal.eligiblePayoutFils > 0 && (
              <Button
                type="button"
                disabled={controlsDisabled}
                onClick={() => setAction({ kind: "payout" })}
              >
                {copy("Record agent payment")}
              </Button>
            )}
          </DealPanel>
        </div>
      </div>
      <DealPanel title={copy("Financial history")}>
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
                        ? copy("Commission receipt")
                        : copy("Agent payment")}{" "}
                      · {formatAed(entry.amountFils, locale)}
                      {entry.voidedAt && (
                        <Badge variant="outline" className="ms-2">
                          {copy("Void")}
                        </Badge>
                      )}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      <BusinessDate value={entry.occurredOn} /> ·{" "}
                      <time dateTime={entry.createdAt}>
                        {copy("Recorded by {v0} on {v1}", {
                          v0: isolate(entry.createdBy.name),
                          v1: recordedDate(entry.createdAt),
                        })}
                      </time>
                    </p>
                    {entry.reference && (
                      <p className="text-sm">
                        {copy("Reference")} <bdi>{entry.reference}</bdi>
                      </p>
                    )}
                    {entry.note && (
                      <p dir="auto" className="text-sm whitespace-pre-wrap">
                        {entry.note}
                      </p>
                    )}
                    {entry.voidedAt && (
                      <p className="text-sm text-muted-foreground">
                        <time dateTime={entry.voidedAt}>
                          {entry.voidedBy
                            ? copy("Voided by {v0} on {v1}", {
                                v0: isolate(entry.voidedBy.name),
                                v1: recordedDate(entry.voidedAt),
                              })
                            : copy("Voided on {v0}", {
                                v0: recordedDate(entry.voidedAt),
                              })}
                        </time>{" "}
                        · <bdi>{entry.voidReason}</bdi>
                      </p>
                    )}
                    {active && !entry.voidedAt && voidBlocked && (
                      <p className="text-sm text-muted-foreground">
                        {copy(
                          "Correct active agent payments before voiding this receipt.",
                        )}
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
                      {copy("Void entry")}
                    </Button>
                  )}
                </li>
              );
            })}
          </ol>
        ) : (
          <p className="text-sm text-muted-foreground">
            {copy("No receipts or agent payments have been recorded.")}
          </p>
        )}
      </DealPanel>
      {active && (
        <DealPanel
          title={copy("Void this deal")}
          actions={
            canVoid && (
              <Button
                type="button"
                variant="outline"
                disabled={controlsDisabled}
                onClick={() => setAction({ kind: "voidDeal" })}
              >
                {copy("Void deal")}
              </Button>
            )
          }
        >
          <p className="text-sm text-muted-foreground">
            {canVoid
              ? copy(
                  "Use this to correct a deal recorded in error. Its financial history stays available.",
                )
              : copy(
                  "A deal can be voided after its active receipt and payment balances are zero.",
                )}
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
          onClose={(reviewRequired) => {
            setAction(undefined);
            if (reviewRequired) setNeedsReview(true);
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
