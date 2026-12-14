/** API messages are untrusted; only stable codes select application-owned copy. */
export function csvImportError(code?: string): string {
  switch (code) {
    case "UNAUTHORIZED":
    case "SESSION_EXPIRED":
      return "Your session has expired. Sign in again to continue.";
    case "FORBIDDEN":
      return "You do not have permission to import records.";
    case "IMPORT_INVALID_CSV":
      return "Choose a valid UTF-8 CSV file.";
    case "IMPORT_LIMIT_EXCEEDED":
      return "Choose a CSV up to 1 MiB and 500 data rows.";
    case "IMPORT_VALIDATION_FAILED":
      return "Fix every invalid row before importing.";
    case "IMPORT_PREVIEW_STALE":
      return "The preview has changed. Preview the same file again before confirming.";
    case "IMPORT_CONFLICT":
    case "IMPORT_RECOVERY_FILE_MISMATCH":
      return "This file does not match the previous confirmation. Select the original file to recover safely.";
    default:
      return "The request could not be completed. Please try again.";
  }
}
