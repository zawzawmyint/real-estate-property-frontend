import type { CrmCopy } from "@/i18n/crm-copy";
/** Translate stable codes only; backend prose is not a UI contract. */
export function schedulingError(
  copy: CrmCopy,
  error: { code: string; requestId?: string },
) {
  const messages: Record<string, string> = {
    UNAUTHENTICATED: "Your session has expired. Sign in again to continue.",
    INVALID_ORIGIN: "Reload this page before trying again.",
    VALIDATION_ERROR: "Check the viewing details and try again.",
    CONFLICT:
      "This record changed. Load the latest details and review before saving.",
    VIEWING_RECEIPT_CONFLICT:
      "This submission was already saved. Review the saved record before making another change.",
    NOT_FOUND: "This record is no longer available to your account.",
    FORBIDDEN: "This record is no longer available to your account.",
  };
  const message = copy(
    messages[error.code] ||
      "The request could not be completed. Please try again.",
  );
  return error.requestId
    ? copy("{message} Reference: {requestId}", {
        message,
        requestId: error.requestId,
      })
    : message;
}
