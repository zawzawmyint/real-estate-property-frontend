"use client";
import { useLocaleNavigationGuard } from "@/i18n/locale-navigation-guard";
import { commissionErrorMessage } from "./error-message";
import { useCrmCopy } from "@/i18n/crm-copy";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "@/i18n/navigation";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api/transport";
import { useClientReady } from "@/lib/use-client-ready";
import { formatAed } from "./input";
import { CommissionRequestId, commissionsPath, DealLink } from "./presentation";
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
  const copy = useCrmCopy();
  const { locale } = copy;
  const router = useRouter();
  const ready = useClientReady();
  const [pending, startTransition] = useTransition();
  const [issue, setIssue] = useState<DealActionError>();
  const [review, setReview] = useState<Review>();
  const [reviewedTerms, setReviewedTerms] = useState<ManagerDeal>();
  const [readError, setReadError] = useState<{ requestId?: string }>();
  const guard = useRef(false);
  const lastIntent = useRef<DealIntent | undefined>(undefined);
  const mustReview =
    !!issue && (!!issue.uncertain || reviewCodes.has(issue.code));
  useLocaleNavigationGuard({ pending, uncertain: mustReview });
  const denied = issue?.status === 401 || issue?.status === 403;

  function perform(intent: DealIntent) {
    lastIntent.current = intent;
    setIssue(undefined);
    setReview(undefined);
    setReviewedTerms(undefined);
    setReadError(undefined);
    startTransition(async () => {
      let result: DealResult;
      try {
        result = await saveCommission(intent);
      } catch {
        result = {
          ok: false,
          error: {
            code: "UNCONFIRMED",
            message: copy("The result could not be confirmed."),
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
    setReadError(undefined);
    setReview(undefined);
    startTransition(async () => {
      try {
        if (intent.kind === "create") {
          const result = await lookupDealFromBrowser(intent.payload.leadId);
          setReview(
            result.deal
              ? {
                  message: copy(
                    "A deal is already recorded for this lead. Review its saved terms.",
                  ),
                  href: `${commissionsPath}/${result.deal.id}`,
                  blocked: true,
                }
              : {
                  message: copy("No saved deal was found for this lead."),
                  blocked: false,
                },
          );
        } else {
          const detail = await readDealFromBrowser(intent.dealId);
          if (!("entries" in detail))
            throw new Error(copy("Manager access is required"));
          if (intent.kind === "terms") setReviewedTerms(detail);
          if (intent.kind === "replace" && detail.replacedByDealId) {
            setReview({
              message: copy(
                "This deal has a corrected record. Review the saved correction.",
              ),
              href: `${commissionsPath}/${detail.replacedByDealId}`,
              blocked: true,
            });
          } else {
            const terms = copy(
              "Saved terms for {v0}, recorded agent {v1}, agency commission {v2} and agent entitlement {v3}.",
              {
                v0: `\u2068${detail.property.title}\u2069`,
                v1: `\u2068${detail.agent.name}\u2069`,
                v2: formatAed(detail.commissionFils, locale),
                v3: formatAed(detail.agentEntitlementFils, locale),
              },
            );
            setReview({
              message:
                intent.kind === "terms"
                  ? terms
                  : copy(
                      "Saved collection {v0} · agent paid {v1}. Open the current deal to review terms and history.",
                      {
                        v0: formatAed(detail.collectedFils, locale),
                        v1: formatAed(detail.paidFils, locale),
                      },
                    ),
              href: `${commissionsPath}/${detail.id}`,
              blocked: false,
            });
          }
        }
      } catch (error) {
        setReadError({
          requestId: error instanceof ApiError ? error.requestId : undefined,
        });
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
    needsReview: mustReview,
    reviewedTerms,
    reviewReadFailed: !!readError,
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
          <p>{commissionErrorMessage(copy, issue)}</p>
          <CommissionRequestId value={issue.requestId} />
          {issue.uncertain && (
            <p>
              {copy(
                "Your values are still here. Check the saved record before retrying.",
              )}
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
                {copy("Check saved record")}
              </Button>
              {review && !review.blocked && (
                <Button
                  type="button"
                  variant="outline"
                  disabled={pending}
                  onClick={resume}
                >
                  {issue.uncertain
                    ? copy("Retry same submission")
                    : copy("Refresh and review changes")}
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
                    {copy("Open saved deal")}
                  </Button>
                ) : (
                  <DealLink href={review.href}>
                    {copy("Open saved deal")}
                  </DealLink>
                ))}
            </div>
          )}
          {review && <p role="status">{review.message}</p>}
          {readError && (
            <p role="status">
              {copy(
                "The current record could not be checked. Try again before submitting further changes.",
              )}{" "}
              <CommissionRequestId value={readError.requestId} />
            </p>
          )}
          {denied && (
            <DealLink href={issue.status === 401 ? "/login" : commissionsPath}>
              {issue.status === 401
                ? copy("Sign in")
                : copy("Back to commissions")}
            </DealLink>
          )}
        </AlertDescription>
      </Alert>
    ),
  };
}
