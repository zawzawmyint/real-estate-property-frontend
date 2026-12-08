"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useClientReady } from "@/lib/use-client-ready";
import { formatAed } from "./input";
import { commissionsPath, DealLink } from "./presentation";
import { lookupDealFromBrowser, readDealFromBrowser } from "./queries";
import type {
  DealActionError,
  DealIntent,
  DealReceipt,
  DealResult,
  ManagerDeal,
  SaveCommission,
} from "./types";

type Review = { message: string; href?: string; blocked: boolean };
const reviewCodes = new Set([
  "CONFLICT",
  "DEAL_ALREADY_EXISTS",
  "DEAL_REPLACEMENT_EXISTS",
  "DEAL_REPLACEMENT_NOT_ALLOWED",
  "TERMS_LOCKED",
  "DEAL_VOID",
  "LEAD_NOT_WON",
]);

export function useCommissionMutation(
  saveCommission: SaveCommission,
  onSaved: (receipt: DealReceipt) => void,
  onOpenSavedDeal?: () => void,
) {
  const router = useRouter();
  const ready = useClientReady();
  const [pending, startTransition] = useTransition();
  const [issue, setIssue] = useState<DealActionError>();
  const [review, setReview] = useState<Review>();
  const [reviewedTerms, setReviewedTerms] = useState<ManagerDeal>();
  const [readError, setReadError] = useState(false);
  const guard = useRef(false);
  const lastIntent = useRef<DealIntent | undefined>(undefined);
  const mustReview =
    !!issue && (!!issue.uncertain || reviewCodes.has(issue.code));
  const denied = issue?.status === 401 || issue?.status === 403;

  function perform(intent: DealIntent) {
    lastIntent.current = intent;
    setIssue(undefined);
    setReview(undefined);
    setReviewedTerms(undefined);
    setReadError(false);
    startTransition(async () => {
      let result: DealResult;
      try {
        result = await saveCommission(intent);
      } catch {
        result = {
          ok: false,
          error: {
            code: "UNCONFIRMED",
            message: "The result could not be confirmed.",
            uncertain: true,
          },
        };
      }
      guard.current = false;
      if (result.ok) {
        startTransition(() => onSaved(result.data));
        return;
      }
      setIssue(result.error);
    });
  }

  async function inspect() {
    const intent = lastIntent.current;
    if (!intent || guard.current) return;
    guard.current = true;
    setReadError(false);
    setReview(undefined);
    startTransition(async () => {
      try {
        if (intent.kind === "create") {
          const result = await lookupDealFromBrowser(intent.payload.leadId);
          setReview(
            result.deal
              ? {
                  message:
                    "A deal is already recorded for this lead. Review its saved terms.",
                  href: `${commissionsPath}/${result.deal.id}`,
                  blocked: true,
                }
              : {
                  message: "No saved deal was found for this lead.",
                  blocked: false,
                },
          );
        } else {
          const detail = await readDealFromBrowser(intent.dealId);
          if (!("entries" in detail))
            throw new Error("Manager access is required");
          if (intent.kind === "terms") setReviewedTerms(detail);
          if (intent.kind === "replace" && detail.replacedByDealId) {
            setReview({
              message:
                "This deal has a corrected record. Review the saved correction.",
              href: `${commissionsPath}/${detail.replacedByDealId}`,
              blocked: true,
            });
          } else {
            const terms = `Saved terms for ${detail.property.title}, recorded agent ${detail.agent.name}, agency commission ${formatAed(detail.commissionFils)} and agent entitlement ${formatAed(detail.agentEntitlementFils)}.`;
            setReview({
              message:
                intent.kind === "terms"
                  ? terms
                  : `Saved collection ${formatAed(detail.collectedFils)} · agent paid ${formatAed(detail.paidFils)}. Open the current deal to review terms and history.`,
              href: `${commissionsPath}/${detail.id}`,
              blocked: false,
            });
          }
        }
      } catch {
        setReadError(true);
      } finally {
        guard.current = false;
      }
    });
  }

  function resume() {
    if (guard.current || !lastIntent.current || !review || review.blocked)
      return;
    if (issue?.uncertain) {
      guard.current = true;
      perform(lastIntent.current);
    } else {
      setIssue(undefined);
      setReview(undefined);
      startTransition(() => router.refresh());
    }
  }

  return {
    pending,
    closeBlocked: pending,
    uncertain: Boolean(issue?.uncertain),
    reviewedTerms,
    reviewReadFailed: readError,
    blocked: !ready || pending || mustReview || denied,
    acquire: () => {
      if (!ready || guard.current || pending || mustReview || denied)
        return false;
      guard.current = true;
      return true;
    },
    release: () => {
      guard.current = false;
    },
    perform,
    feedback: issue && (
      <Alert variant="destructive">
        <AlertDescription className="space-y-2">
          <p>{issue.message}</p>
          {issue.uncertain && (
            <p>
              Your values are still here. Check the saved record before
              retrying.
            </p>
          )}
          {mustReview && (
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={pending}
                onClick={inspect}
              >
                Check saved record
              </Button>
              {review && !review.blocked && (
                <Button
                  type="button"
                  variant="outline"
                  disabled={pending}
                  onClick={resume}
                >
                  {issue.uncertain
                    ? "Retry same submission"
                    : "Refresh and review changes"}
                </Button>
              )}
              {review?.href &&
                (onOpenSavedDeal ? (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={pending}
                    onClick={onOpenSavedDeal}
                  >
                    Open saved deal
                  </Button>
                ) : (
                  <DealLink href={review.href}>Open saved deal</DealLink>
                ))}
            </div>
          )}
          {review && <p role="status">{review.message}</p>}
          {readError && (
            <p role="status">
              The current record could not be checked. Try again before
              submitting further changes.
            </p>
          )}
          {denied && (
            <DealLink href={issue.status === 401 ? "/login" : commissionsPath}>
              {issue.status === 401 ? "Sign in" : "Back to commissions"}
            </DealLink>
          )}
        </AlertDescription>
      </Alert>
    ),
  };
}
