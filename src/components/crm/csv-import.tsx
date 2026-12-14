"use client";
import { useCrmCopy, crmValidationMessage } from "@/i18n/crm-copy";
import { useLocaleNavigationGuard } from "@/i18n/locale-navigation-guard";
import { Link } from "@/i18n/navigation";
import { csvImportError } from "./csv-import-copy";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { DataColumn } from "./data-table";
import { DataTable } from "./data-table";
import {
  chooseIdentity,
  recoverPending,
  type PendingImport,
} from "./csv-import-state";
import { CsvImportFileField } from "./csv-import-file-field";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { useClientReady } from "@/lib/use-client-ready";
type Issue = { rowNumber: number; column: string; message: string };
type Row = { rowNumber: number; values: string[] };
type Preview = {
  schemaVersion: number;
  digest: string;
  valid: boolean;
  totalRows: number;
  validRows: number;
  issueCount: number;
  issues: Issue[];
  previewRows: Row[];
};
type Outcome<T> =
  | { ok: true; data: T }
  | {
      ok: false;
      error: {
        code?: string;
        message: string;
        uncertain?: boolean;
        fieldErrors?: Record<string, string[]>;
      };
      issues?: Issue[];
      issueCount?: number;
    };
export function CsvImport<P extends Preview>({
  storageKey,
  columns,
  preview: previewAction,
  commit,
  completionHref,
  completionLabel,
  maxBytes = 1048576,
  itemLabels,
  renderWarnings,
  requiresAcknowledgement,
  recoverLegacy,
}: {
  storageKey: string;
  columns: readonly DataColumn<Row>[];
  preview: (file: File) => Promise<Outcome<P>>;
  commit: (
    file: File,
    identity: PendingImport,
    preview: P,
    acknowledged: boolean,
  ) => Promise<Outcome<{ createdCount: number }>>;
  completionHref: string;
  /** Localized link text supplied by the owning feature. */
  completionLabel: string;
  maxBytes?: number;
  /** Localized nouns supplied by the owning feature. */
  itemLabels?: { singular: string; plural: string };
  renderWarnings?: (
    preview: P,
    acknowledged: boolean,
    change: (value: boolean) => void,
    disabled: boolean,
  ) => ReactNode;
  requiresAcknowledgement?: (preview: P) => boolean;
  recoverLegacy?: (
    file: File,
    identity: PendingImport,
  ) => Promise<Outcome<{ createdCount: number }>>;
}) {
  const t = useCrmCopy();
  const recordLabels = itemLabels ?? {
    singular: t("record"),
    plural: t("records"),
  };
  const ready = useClientReady();
  const [file, setFile] = useState<File | null>(null),
    [preview, setPreview] = useState<P | null>(null),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState(""),
    [fileError, setFileError] = useState<string | undefined>(undefined),
    [warning, setWarning] = useState(""),
    [issues, setIssues] = useState<Issue[]>([]),
    [issueCount, setIssueCount] = useState(0),
    [complete, setComplete] = useState<number | null>(null),
    [uncertain, setUncertain] = useState(false),
    [confirmRisk, setConfirmRisk] = useState(false);
  const [acknowledgedWarnings, setAcknowledgedWarnings] = useState(false);
  const [recoveryRequired, setRecoveryRequired] = useState(true);
  const riskAction = useRef<"preview" | "commit">("commit");
  const definiteNoWrite = useRef(false);
  const pending = useRef<PendingImport | null>(null),
    risk = useRef(false),
    guard = useRef(false),
    generation = useRef(0),
    input = useRef<HTMLInputElement>(null);
  useLocaleNavigationGuard({
    dirty: file !== null,
    pending: busy,
    uncertain: uncertain || recoveryRequired,
  });
  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      try {
        const recovered = recoverPending(sessionStorage.getItem(storageKey));
        pending.current = recovered.pending;
        risk.current = recovered.risk;
        setRecoveryRequired(Boolean(recovered.pending) || recovered.risk);
        if (recovered.pending)
          setWarning(
            "An earlier import needs confirmation. Select the same file and preview it to recover safely.",
          );
        if (recovered.risk)
          setWarning(
            "Previous confirmation details could not be recovered. Starting again can create duplicates.",
          );
      } catch {
        risk.current = true;
        setWarning(
          "Reload recovery is unavailable. Keep this page open for safe confirmation retries.",
        );
      }
    });
    return () => {
      active = false;
    };
  }, [storageKey]);
  function finish(createdCount: number) {
    setWarning("");
    try {
      sessionStorage.removeItem(storageKey);
    } catch {
      setWarning(
        "Saved successfully, but recovery details could not be cleared in this browser.",
      );
    }
    pending.current = null;
    risk.current = false;
    setRecoveryRequired(false);
    setFile(null);
    setPreview(null);
    setIssues([]);
    setIssueCount(0);
    setUncertain(false);
    setComplete(createdCount);
    if (input.current) input.current.value = "";
  }
  async function runPreview(acceptRecoveryRisk = false) {
    if (guard.current || !file) return;
    guard.current = true;
    setBusy(true);
    setMessage("");
    setFileError(undefined);
    setAcknowledgedWarnings(false);
    const current = ++generation.current;
    try {
      if (
        recoverLegacy &&
        pending.current?.schemaVersion === 1 &&
        !acceptRecoveryRisk
      ) {
        const recovered = await recoverLegacy(file, pending.current);
        if (current !== generation.current) return;
        if (recovered.ok) {
          finish(recovered.data.createdCount);
          return;
        }
        setMessage(csvImportError(recovered.error.code));
        setUncertain(Boolean(recovered.error.uncertain));
        if (
          [
            "IMPORT_PREVIEW_STALE",
            "IMPORT_CONFLICT",
            "IMPORT_RECOVERY_FILE_MISMATCH",
          ].includes(recovered.error.code || "")
        ) {
          riskAction.current = "preview";
          setConfirmRisk(true);
        }
        return;
      }
      const result = await previewAction(file);
      if (current !== generation.current) return;
      if (result.ok) {
        setPreview(result.data);
        setUncertain(
          pending.current?.digest === result.data.digest &&
            pending.current.schemaVersion === result.data.schemaVersion &&
            !definiteNoWrite.current,
        );
        setIssues(result.data.issues);
        setIssueCount(result.data.issueCount);
      } else {
        setPreview(null);
        setMessage(csvImportError(result.error.code));
        setFileError(
          crmValidationMessage(t, result.error.fieldErrors?.file?.[0]),
        );
      }
    } catch {
      setMessage("The preview could not be loaded. Try again.");
    } finally {
      guard.current = false;
      setBusy(false);
    }
  }
  async function runCommit(acknowledged = false) {
    if (guard.current || !file || !preview?.valid) return;
    if (
      !uncertain &&
      requiresAcknowledgement?.(preview) &&
      !acknowledgedWarnings
    )
      return;
    let identity: PendingImport;
    try {
      identity = chooseIdentity(
        pending.current,
        preview.digest,
        preview.schemaVersion,
        risk.current,
        acknowledged,
      );
    } catch {
      riskAction.current = "commit";
      setConfirmRisk(true);
      return;
    }
    guard.current = true;
    pending.current = identity;
    setRecoveryRequired(true);
    definiteNoWrite.current = false;
    setConfirmRisk(false);
    setBusy(true);
    setMessage("");
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(identity));
    } catch {
      setWarning(
        "Reload recovery is unavailable. Keep this page open; retries here reuse the same confirmation.",
      );
    }
    try {
      const result = await commit(
        file,
        identity,
        preview,
        acknowledgedWarnings,
      );
      if (result.ok) {
        finish(result.data.createdCount);
      } else {
        setMessage(csvImportError(result.error.code));
        setUncertain(uncertain || Boolean(result.error.uncertain));
        setRecoveryRequired(uncertain || Boolean(result.error.uncertain));
        if (result.error.code === "IMPORT_DUPLICATE_REVIEW_REQUIRED") {
          definiteNoWrite.current = !uncertain;
          setPreview(null);
          setAcknowledgedWarnings(false);
          setMessage(
            "Matching phone numbers changed. Preview the same file and acknowledge the current warnings before confirming again. No leads were imported.",
          );
        }
        if (result.issues) {
          setIssues(result.issues);
          setIssueCount(result.issueCount ?? result.issues.length);
          setPreview(null);
        }
      }
    } catch {
      setMessage(
        "The import could not be confirmed. Retry confirmation with the same file.",
      );
      setUncertain(true);
    } finally {
      guard.current = false;
      setBusy(false);
    }
  }
  return (
    <div className="min-w-0 space-y-6">
      {warning && (
        <Alert>
          <AlertDescription>{t(warning)}</AlertDescription>
        </Alert>
      )}
      {complete !== null ? (
        <section role="status" className="space-y-3">
          <h2 className="text-xl font-semibold">{t("Import complete")}</h2>
          <p>
            {t("{count} {items} created.", {
              count: complete,
              items:
                complete === 1 ? recordLabels.singular : recordLabels.plural,
            })}
          </p>
          <Link href={completionHref} className="underline">
            {completionLabel}
          </Link>
        </section>
      ) : (
        <>
          <div className="max-w-xl space-y-4">
            <CsvImportFileField
              ref={input}
              disabled={!ready || busy}
              onChange={(event) => {
                generation.current++;
                setFile(event.target.files?.[0] ?? null);
                setPreview(null);
                setIssues([]);
                setIssueCount(0);
                setMessage("");
                setFileError(undefined);
                setUncertain(false);
                setAcknowledgedWarnings(false);
              }}
              error={
                file && file.size > maxBytes
                  ? t("Choose a CSV up to 1 MiB.")
                  : fileError
              }
            />
            <Button
              disabled={!ready || busy || !file || file.size > maxBytes}
              onClick={() => void runPreview()}
            >
              {t("Preview CSV")}
            </Button>
          </div>
          <div role="status" aria-live="polite">
            {busy
              ? preview
                ? t("Confirming import…")
                : t("Validating CSV…")
              : preview
                ? t("{valid} of {total} rows valid.", {
                    valid: preview.validRows,
                    total: preview.totalRows,
                  })
                : ""}
          </div>
          {message && (
            <Alert variant="destructive">
              <AlertDescription>{t(message)}</AlertDescription>
            </Alert>
          )}
          {issueCount > 0 && (
            <Alert variant="destructive">
              <AlertDescription>
                <p>
                  {t(
                    "{count} issues. No records will be imported. Fix every invalid row and preview again.",
                    { count: issueCount },
                  )}
                </p>
                <ul className="mt-2 list-disc space-y-1 ps-5">
                  {issues.map((issue, index) => (
                    <li key={index}>
                      {t("Row {row}", { row: issue.rowNumber })},{" "}
                      <bdi>{issue.column}</bdi>:{" "}
                      {crmValidationMessage(t, issue.message)}
                    </li>
                  ))}
                </ul>
                {issueCount > issues.length && (
                  <p>
                    {t("Showing the first {count} issues.", {
                      count: issues.length,
                    })}
                  </p>
                )}
              </AlertDescription>
            </Alert>
          )}
          {preview && (
            <section className="min-w-0 space-y-4">
              <h2 className="text-xl font-semibold">{t("CSV preview")}</h2>
              <p className="text-sm text-muted-foreground">
                {t("Showing {shown} of {total} rows. All rows are validated.", {
                  shown: preview.previewRows.length,
                  total: preview.totalRows,
                })}
              </p>
              <DataTable
                rows={preview.previewRows}
                columns={columns}
                getRowKey={(row) => row.rowNumber}
                label={t("CSV preview")}
                empty={<p>{t("No data rows.")}</p>}
              />
              {renderWarnings?.(
                preview,
                acknowledgedWarnings,
                setAcknowledgedWarnings,
                !ready || busy,
              )}
              {preview.valid && (
                <div className="space-y-4">
                  <Button
                    disabled={
                      !ready ||
                      busy ||
                      (!uncertain &&
                        Boolean(requiresAcknowledgement?.(preview)) &&
                        !acknowledgedWarnings)
                    }
                    onClick={() => void runCommit()}
                  >
                    {uncertain
                      ? t("Retry confirmation")
                      : t("Import {count} {items}", {
                          count: preview.totalRows,
                          items:
                            preview.totalRows === 1
                              ? recordLabels.singular
                              : recordLabels.plural,
                        })}
                  </Button>
                </div>
              )}
            </section>
          )}
        </>
      )}
      <Dialog open={confirmRisk} onOpenChange={setConfirmRisk}>
        <DialogContent>
          <DialogTitle>{t("Start another import?")}</DialogTitle>
          <DialogDescription>
            {t(
              "A previous import may have completed. Starting another batch can create duplicates. Check existing records first. Continue only if you accept that risk.",
            )}
          </DialogDescription>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmRisk(false)}>
              {t("Cancel")}
            </Button>
            <Button
              onClick={() => {
                if (riskAction.current === "preview") {
                  pending.current = null;
                  risk.current = false;
                  setRecoveryRequired(false);
                  definiteNoWrite.current = false;
                  try {
                    sessionStorage.removeItem(storageKey);
                  } catch {
                    /* In-memory identity is explicitly reset by the user. */
                  }
                  setConfirmRisk(false);
                  void runPreview(true);
                } else void runCommit(true);
              }}
            >
              {t("I understand, start new batch")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
