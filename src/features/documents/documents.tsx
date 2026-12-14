"use client";
import { useCallback, useRef, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useClientReady } from "@/lib/use-client-ready";
import { useLocaleNavigationGuard } from "@/i18n/locale-navigation-guard";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { refreshDocuments } from "./actions";
import { execute, errorKey, type Operation } from "./transfer";
import { DocumentDialog, type Intent } from "./document-dialog";
import { DocumentLists } from "./lists";
import type { ReadResult, Scope } from "./model";

type Retry = { operation: Operation; key: string };
export function Documents({
  initial,
  scope,
  enquiry,
  dealId,
}: {
  initial: ReadResult;
  scope: Scope;
  enquiry?: string;
  dealId?: string;
}) {
  const t = useTranslations("portal.documents");
  const ready = useClientReady();
  const [local, setLocal] = useState({ source: initial, result: initial });
  const [intent, setIntent] = useState<Intent>();
  const [message, setMessage] = useState("");
  const [retry, setRetry] = useState<Retry>();
  const [busy, setBusy] = useState(false);
  const [epoch, setEpoch] = useState(0);
  const saving = useRef(false);
  const generation = useRef(0);
  const latestInitial = useRef(initial);
  useEffect(() => {
    latestInitial.current = initial;
  }, [initial]);
  const heading = useRef<HTMLDivElement>(null);
  const { data, status } = local.source === initial ? local.result : initial;
  useLocaleNavigationGuard({ pending: busy, uncertain: !!retry });
  const refresh = useCallback(
    async (preserveForm = false) => {
      // A route refresh can replace the page snapshot while the upload is
      // scanning. Reconcile against the snapshot at read time, not upload time.
      const source = latestInitial.current;
      const id = ++generation.current;
      setBusy(true);
      if (!preserveForm) setIntent(undefined);
      setEpoch((v) => v + 1);
      const result = await refreshDocuments(scope).catch(
        () => ({ data: null, status: 503 }) as const,
      );
      if (id !== generation.current) return;
      // A mobile file chooser can temporarily hide the tab. Keep the draft only
      // when the live account, recipients and document revisions still match.
      if (
        preserveForm &&
        (!result.data || JSON.stringify(data) !== JSON.stringify(result.data))
      )
        setIntent(undefined);
      setLocal({ source, result });
      if ([401, 403, 404].includes(result.status)) setRetry(undefined);
      setBusy(false);
    },
    [scope, data],
  );

  useEffect(() => {
    function recheck() {
      if (!document.hidden && !saving.current) void refresh(true);
    }
    function onShow(event: PageTransitionEvent) {
      if (event.persisted) recheck();
    }
    document.addEventListener("visibilitychange", recheck);
    window.addEventListener("pageshow", onShow);
    window.addEventListener("lead-link-changed", recheck);
    return () => {
      document.removeEventListener("visibilitychange", recheck);
      window.removeEventListener("pageshow", onShow);
      window.removeEventListener("lead-link-changed", recheck);
    };
  }, [refresh]);

  async function save(
    operation: Operation,
    progress: (value: number) => void,
    key: string = crypto.randomUUID(),
  ) {
    if (saving.current) return "";
    saving.current = true;
    setBusy(true);
    setMessage("");
    try {
      const result = await execute(scope, operation, key, progress).catch(
        () => 0,
      );
      const uncertain = result === 0 || (result >= 500 && result !== 503);
      if (
        (result >= 200 && result < 300) ||
        uncertain ||
        [401, 403, 404, 409].includes(result)
      ) {
        setRetry(uncertain ? { operation, key } : undefined);
        setMessage(
          uncertain
            ? t("uncertain")
            : result < 300
              ? t("saved")
              : t(errorKey(result)),
        );
        await refresh();
        requestAnimationFrame(() => heading.current?.focus());
        return "";
      }
      const error = t(errorKey(result));
      if (retry) {
        setRetry(undefined);
        setMessage(error);
      }
      return error;
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }
  return (
    <div className="min-w-0 space-y-4 text-sm leading-relaxed wrap-anywhere">
      <div
        ref={heading}
        tabIndex={-1}
        className="flex flex-wrap items-center justify-between gap-2"
      >
        {data && scope.leadId && (
          <span className="font-medium">
            {t("progress", {
              verified: data.verified,
              required: data.required,
            })}
          </span>
        )}
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={!ready || busy}
          onClick={() => {
            if (!retry) setMessage("");
            void refresh();
          }}
        >
          {t("refresh")}
        </Button>
      </div>
      {message && (
        <Alert>
          <AlertDescription role="status">{message}</AlertDescription>
        </Alert>
      )}
      {!data && !busy && (
        <Alert variant="destructive">
          <AlertDescription>{t(errorKey(status))}</AlertDescription>
        </Alert>
      )}
      {busy && !intent && <p role="status">{t("loading")}</p>}
      {retry && data && (
        <div className="flex flex-wrap gap-2">
          <Button
            disabled={busy}
            onClick={() => {
              setRetry(undefined);
              setMessage("");
            }}
            variant="outline"
          >
            {t("reviewed")}
          </Button>
          <Button
            disabled={busy}
            onClick={() => save(retry.operation, () => {}, retry.key)}
          >
            {t("retry")}
          </Button>
        </div>
      )}
      {data && (!busy || intent) && (
        <div inert={!ready || busy}>
          <DocumentLists
            key={epoch}
            data={data}
            leadId={scope.leadId}
            enquiry={enquiry}
            refresh={refresh}
            open={retry ? undefined : setIntent}
          />
        </div>
      )}
      {intent && data && (
        <DocumentDialog
          intent={intent}
          pending={busy}
          dealId={
            data.eligibleDealId === undefined
              ? dealId
              : (data.eligibleDealId ?? undefined)
          }
          close={() => setIntent(undefined)}
          save={save}
        />
      )}
    </div>
  );
}
