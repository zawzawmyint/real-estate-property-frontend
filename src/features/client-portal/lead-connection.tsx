"use client";
import { useLocale, useTranslations } from "next-intl";
import { useLocaleNavigationGuard } from "@/i18n/locale-navigation-guard";
import { use, useEffect, useRef, useState, useTransition } from "react";
import { Link } from "@/i18n/navigation";
import { LeadSection } from "@/features/leads/crm/lead-form-fields";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useClientReady } from "@/lib/use-client-ready";
import { changeLeadConnection } from "./actions";
import { readLeadConnection } from "./reconcile";
import type { LinkStatus, StaffOperation } from "./types";

type ConnectionProps = {
  id: string;
  email: string | null;
  version: number;
  manager: boolean;
  serverVersion: number;
};
type StatusRead = Promise<LinkStatus | null | false>;
export function LeadConnection({
  status,
  ...props
}: ConnectionProps & { status: StatusRead }) {
  const initial = use(status);
  if (initial === false) return null;
  return <ConnectionPanel initial={initial} source={status} {...props} />;
}
function ConnectionPanel({
  id,
  email,
  version,
  manager,
  initial,
  source,
  serverVersion,
}: ConnectionProps & { initial: LinkStatus | null; source: StatusRead }) {
  const ready = useClientReady();
  const t = useTranslations("portal.connection");
  const locale = useLocale();
  const guard = useRef(false);
  const [local, setLocal] = useState<{
    source: StatusRead;
    value: LinkStatus | null;
  }>();
  const state =
    local?.source === source
      ? local.value
      : version === serverVersion
        ? initial
        : undefined;
  const [confirm, setConfirm] = useState(false);
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState("");
  const [needsReload, setNeedsReload] = useState(false);
  const [unresolved, setUnresolved] = useState(false);
  useLocaleNavigationGuard({ pending, uncertain: unresolved });
  useEffect(() => {
    if (version === serverVersion) return;
    let active = true;
    // Lead mutations invalidate invitations before the next server render.
    void readLeadConnection(id)
      .catch(() => null)
      .then((value) => {
        if (active) setLocal({ source, value });
      });
    return () => {
      active = false;
    };
  }, [id, source, version, serverVersion]);
  function act(operation?: StaffOperation) {
    if (!ready || guard.current || (unresolved && operation)) return;
    guard.current = true;
    startTransition(async () => {
      setMessage("");
      let uncertainWrite = unresolved;
      try {
        if (operation) {
          uncertainWrite = true;
          const result = await changeLeadConnection(id, operation);
          uncertainWrite = !result.ok && Boolean(result.uncertain);
          if (result.ok) {
            setMessage(
              operation.kind === "invite"
                ? t("sent")
                : operation.kind === "revoke"
                  ? t("revoked")
                  : t("unlinked"),
            );
          } else if (result.code === "LEAD_CHANGED") {
            setNeedsReload(true);
            setMessage(t("changed"));
          } else if (result.code === "RATE_LIMITED") {
            setMessage(t("limited"));
          } else {
            setMessage(result.uncertain ? t("uncertain") : t("failed"));
          }
        }
        const value = await readLeadConnection(id);
        setLocal({ source, value });
        setUnresolved(uncertainWrite && value === null);
      } catch {
        setMessage(t("network"));
        const value = await readLeadConnection(id).catch(() => null);
        setLocal({ source, value });
        setUnresolved(uncertainWrite && value === null);
      } finally {
        if (operation?.kind === "unlink")
          window.dispatchEvent(new Event("lead-link-changed"));
        setConfirm(false);
        guard.current = false;
      }
    });
  }
  const disabled = !ready || pending;
  return (
    <LeadSection title={t("title")}>
      {state === undefined && !unresolved ? (
        <p role="status" className="text-sm">
          {t("checking")}
        </p>
      ) : !state || unresolved ? (
        <Alert>
          <AlertDescription>
            {t("unavailable")}{" "}
            <Button variant="outline" disabled={disabled} onClick={() => act()}>
              {t("check")}
            </Button>
          </AlertDescription>
        </Alert>
      ) : state.linked ? (
        <div className="space-y-3">
          <p className="text-sm">{t("connected")}</p>
          {manager &&
            (confirm ? (
              <div className="space-y-2">
                <p className="text-sm">
                  {t("unlinkQuestion")} {t("unlinkDocuments")}
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    disabled={disabled}
                    onClick={() => act({ kind: "unlink" })}
                  >
                    {t("confirmUnlink")}
                  </Button>
                  <Button
                    variant="outline"
                    disabled={disabled}
                    onClick={() => setConfirm(false)}
                  >
                    {t("cancel")}
                  </Button>
                </div>
              </div>
            ) : (
              <Button
                variant="outline"
                disabled={disabled}
                onClick={() => setConfirm(true)}
              >
                {t("unlink")}
              </Button>
            ))}
        </div>
      ) : (
        <div className="space-y-3 text-sm">
          {state.pendingInvitation && (
            <p>
              {state.pendingInvitation.valid ? t("pending") : t("expired")} ·
              {t("expires")}{" "}
              {new Intl.DateTimeFormat(locale === "ar" ? "ar-AE" : "en-GB", {
                calendar: "gregory",
                numberingSystem: "latn",
                dateStyle: "medium",
                timeZone: "Asia/Dubai",
              }).format(new Date(state.pendingInvitation.expiresAt))}
            </p>
          )}
          {email ? (
            <p className="break-words">
              {t.rich("send", {
                address: email,
                email: (chunks) => <bdi dir="ltr">{chunks}</bdi>,
              })}
            </p>
          ) : (
            <p>
              {t("emailNeeded")}{" "}
              <Link
                className="font-medium text-primary underline"
                href={"/crm/leads/" + id + "/edit"}
              >
                {t("addEmail")}
              </Link>
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            {email && (
              <Button
                disabled={disabled || needsReload}
                onClick={() =>
                  act({ kind: "invite", expectedVersion: version })
                }
              >
                {state.pendingInvitation ? t("resend") : t("invite")}
              </Button>
            )}
            {state.pendingInvitation && (
              <Button
                variant="outline"
                disabled={disabled}
                onClick={() =>
                  act({
                    kind: "revoke",
                    invitationId: state.pendingInvitation!.id,
                  })
                }
              >
                {t("revoke")}
              </Button>
            )}
          </div>
        </div>
      )}
      {needsReload && (
        <Button
          variant="outline"
          disabled={disabled}
          onClick={() => window.location.reload()}
        >
          {t("reload")}
        </Button>
      )}
      <p role="status" className="text-sm text-muted-foreground">
        {pending ? t("checking") : message}
      </p>
    </LeadSection>
  );
}
