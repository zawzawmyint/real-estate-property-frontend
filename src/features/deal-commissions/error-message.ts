import type { CrmCopy } from "@/i18n/crm-copy";
import type { DealActionError } from "./types";

const messages: ReadonlyMap<string, string> = new Map([
  ["AMOUNT_EXCEEDS_BALANCE", "The amount exceeds the remaining balance."],
  [
    "COMMISSION_NOT_COLLECTED",
    "Agent payments become available after the agency has received the full commission.",
  ],
  ["CONFLICT", "The record changed. Refresh and try again."],
  [
    "DEAL_ALREADY_EXISTS",
    "A deal is already recorded for this lead. Review its saved terms.",
  ],
  [
    "DEAL_NOT_EMPTY",
    "A deal can be voided after its active receipt and payment balances are zero.",
  ],
  [
    "DEAL_REPLACEMENT_EXISTS",
    "This deal has a corrected record. Review the saved correction.",
  ],
  [
    "DEAL_REPLACEMENT_NOT_ALLOWED",
    "A corrected deal requires the latest void record with zero active balances and a Won lead.",
  ],
  ["DEAL_VOID", "This deal has been voided."],
  [
    "ENTRY_VOID_BLOCKED",
    "Correct active agent payments before voiding this receipt.",
  ],
  ["LEAD_NOT_WON", "A lead must be Won before recording a deal."],
  ["NETWORK_ERROR", "The commission service could not be reached."],
  ["NOT_FOUND", "This commission record is unavailable to your account."],
  ["SERVICE_UNAVAILABLE", "The commission service is temporarily unavailable."],
  ["TERMS_LOCKED", "Terms are locked because this deal has financial history."],
  ["VALIDATION_ERROR", "Check the commission details and try again."],
]);

export function commissionErrorMessage(copy: CrmCopy, error: DealActionError) {
  if (
    error.uncertain ||
    error.code === "UNCONFIRMED" ||
    error.code === "INVALID_RESPONSE"
  )
    return copy("The result could not be confirmed.");
  if (error.status === 401 || error.code === "UNAUTHENTICATED")
    return copy("Your session has expired. Sign in again to continue.");
  if (error.code === "SESSION_CHANGED")
    return copy(
      "Your staff session changed. Reload the page before continuing.",
    );
  if (error.code === "INVALID_ORIGIN")
    return copy("Reload the page before continuing.");
  if (error.status === 403 || error.code === "FORBIDDEN")
    return copy("Your account cannot change commission records.");

  return copy(
    messages.get(error.code) ??
      "The commission request could not be completed.",
  );
}
