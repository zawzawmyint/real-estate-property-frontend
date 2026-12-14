"use client";
import { useRef, useState, useEffect, useId } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { errorKey } from "./transfer";
import type { DocumentFile } from "./model";

export function Files({
  context,
  path,
  files,
  refresh,
}: {
  context: string;
  path: string;
  files: DocumentFile[];
  refresh: () => void;
}) {
  const t = useTranslations("portal.documents");
  const contextId = useId();
  const [preview, setPreview] = useState<{ url: string; name: string }>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const request = useRef<AbortController | null>(null);
  useEffect(
    () => () => {
      request.current?.abort();
    },
    [],
  );
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview.url);
    },
    [preview],
  );
  async function open(file: DocumentFile, mode: "preview" | "download") {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(
        path + "/files/" + file.fileId + "?mode=" + mode,
        {
          cache: "no-store",
          redirect: "error",
          signal: AbortSignal.any([
            controller.signal,
            AbortSignal.timeout(60000),
          ]),
        },
      );
      if (!response.ok) {
        setError(
          t(
            mode === "preview" && response.status === 415
              ? "noPreview"
              : errorKey(response.status),
          ),
        );
        if ([401, 403, 404].includes(response.status)) refresh();
        return;
      }
      const blob = await response.blob();
      if (controller.signal.aborted) return;
      const url = URL.createObjectURL(blob);
      if (mode === "preview") setPreview({ url, name: file.displayName });
      else {
        const link = document.createElement("a");
        link.download = file.displayName;
        link.href = url;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
    } catch {
      if (!controller.signal.aborted) setError(t("failed"));
    } finally {
      request.current = null;
      setBusy(false);
    }
  }
  return (
    <div aria-busy={busy} className="space-y-2">
      <span id={contextId} className="sr-only">
        {context}
      </span>
      {files.map((file) => (
        <div
          key={file.fileId}
          className="flex flex-wrap items-center gap-x-2 rounded-lg bg-muted p-2"
        >
          <bdi className="min-w-0 flex-auto wrap-anywhere">
            {file.displayName}
          </bdi>
          {["image/png", "image/jpeg"].includes(file.mediaType) && (
            <Button
              size="sm"
              variant="ghost"
              aria-label={t("preview") + " " + file.displayName}
              aria-describedby={contextId}
              disabled={busy}
              onClick={() => open(file, "preview")}
            >
              {t("preview")}
            </Button>
          )}
          <Button
            size="sm"
            variant="outline"
            aria-label={t("download") + " " + file.displayName}
            aria-describedby={contextId}
            disabled={busy}
            onClick={() => open(file, "download")}
          >
            {t("download")}
          </Button>
        </div>
      ))}
      {busy && <p role="status">{t("loading")}</p>}
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <Dialog
        open={!!preview}
        onOpenChange={(open) => {
          if (!open) setPreview(undefined);
        }}
      >
        <DialogContent className="sm:max-w-2xl">
          <DialogTitle className="pe-10 wrap-anywhere">
            <bdi>{preview?.name}</bdi>
          </DialogTitle>
          {/* Private object URLs must never enter Next image optimization. */}
          {preview && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={preview.url}
              alt={preview.name}
              className="mx-auto max-h-[70dvh] max-w-full object-contain"
              onError={() => {
                setPreview(undefined);
                setError(t("noPreview"));
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
