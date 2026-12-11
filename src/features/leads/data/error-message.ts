import type { CrmCopy } from "@/i18n/crm-copy";
type Failure = {
  code: string;
  status?: number;
  requestId?: string;
  uncertain?: boolean;
};
const messages = {
  UNAUTHENTICATED: "Your session has expired. Sign in again to continue.",
  UNAUTHORIZED: "Your session has expired. Sign in again to continue.",
  FORBIDDEN: "You do not have permission to perform this action.",
  SESSION_CHANGED:
    "Your staff session changed. Reload this page before importing.",
  VALIDATION_ERROR: "Check the highlighted fields and try again.",
  LEAD_DUPLICATE_REVIEW_REQUIRED:
    "Review matching leads and acknowledge before saving a separate lead.",
  LEAD_NOT_FOUND: "This lead is no longer available to your account.",
  VERSION_CONFLICT:
    "This lead changed. Reload the latest details before saving.",
  CONFLICT: "This lead changed. Reload the latest details before saving.",
  NOT_FOUND: "This lead is no longer available to your account.",
  LEAD_PHONE_INVALID: "Enter a valid phone number.",
  RATE_LIMITED: "Too many requests. Please wait and try again.",
};
export function leadErrorMessage(copy: CrmCopy, error: Failure): string {
  const message = error.uncertain
    ? "The response could not be confirmed. Your entries have been preserved."
    : (messages[error.code as keyof typeof messages] ??
      (error.status === 401
        ? messages.UNAUTHENTICATED
        : error.status === 403
          ? messages.FORBIDDEN
          : error.status === 404
            ? messages.LEAD_NOT_FOUND
            : "The request could not be completed. Please try again."));
  const translated = copy(message);
  return error.requestId
    ? translated + " " + copy("Request ID: {v0}", { v0: error.requestId })
    : translated;
}
