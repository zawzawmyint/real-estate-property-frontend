"use client";
import { useTranslations } from "next-intl";
import { useLocaleNavigationGuard } from "@/i18n/locale-navigation-guard";
import { useEffect, useRef, useState } from "react";
import { Link } from "@/i18n/navigation";
import { AuthForm } from "./auth-form";
import { portalAuth } from "./native-client";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { buttonVariants } from "@/components/ui/button-variants";
import { accountHome, invitationToken } from "./input";
import { registrationReturn } from "./registration-return";
import { acceptInvitation } from "./actions";

type Mode = "verify-email" | "reset-password" | "invitation";
export function SecurityLink({
  mode,
  clientEmail,
}: {
  mode: Mode;
  clientEmail?: string;
}) {
  const [link, setLink] = useState<{
    token: string | null;
    version: number;
    verificationError: boolean;
  }>();
  const captured = useRef(false);
  const t = useTranslations("portal.security");
  useLocaleNavigationGuard({ sensitiveToken: !link });
  useEffect(() => {
    function capture() {
      const url = new URL(window.location.href);
      if (!url.hash && captured.current) return;
      captured.current = true;
      const raw =
        mode === "invitation"
          ? invitationToken(url.hash)
          : new URLSearchParams(url.hash.slice(1)).get("token");
      const verificationError =
        mode === "verify-email" &&
        [
          "TOKEN_EXPIRED",
          "INVALID_TOKEN",
          "INVALID_USER",
          "USER_NOT_FOUND",
        ].includes(url.searchParams.get("error")?.toUpperCase() ?? "");
      window.history.replaceState(window.history.state, "", url.pathname);
      setLink((previous) => ({
        token: raw && raw.length <= 4096 ? raw : null,
        version: (previous?.version ?? 0) + 1,
        verificationError,
      }));
    }
    capture();
    window.addEventListener("hashchange", capture);
    return () => window.removeEventListener("hashchange", capture);
  }, [mode]);
  if (!link) return <p role="status">{t("opening")}</p>;
  // A new email link gets its own confirmation state, even during an earlier request.
  return (
    <LinkConfirmation
      key={link.version}
      mode={mode}
      initialToken={link.token}
      verificationError={link.verificationError}
      clientEmail={clientEmail}
    />
  );
}
function LinkConfirmation({
  mode,
  initialToken,
  verificationError,
  clientEmail,
}: {
  mode: Mode;
  initialToken: string | null;
  verificationError: boolean;
  clientEmail?: string;
}) {
  const t = useTranslations("portal.security");
  const [token, setToken] = useState(initialToken);
  const [pending, setPending] = useState(false);
  const [unresolved, setUnresolved] = useState(false);
  const [done, setDone] = useState(false);
  const [message, setMessage] = useState(
    verificationError ? t("invalidVerify") : "",
  );
  const [returnTo, setReturnTo] = useState(accountHome);
  const guard = useRef(false);
  useLocaleNavigationGuard({
    pending,
    uncertain: unresolved,
    sensitiveToken: mode !== "reset-password" && Boolean(token),
  });
  async function confirm() {
    if (!token || guard.current) return;
    guard.current = true;
    setPending(true);
    setMessage("");
    try {
      if (mode === "invitation") {
        const result = await acceptInvitation(token);
        if (!result.ok) {
          setUnresolved(Boolean(result.uncertain));
          setMessage(
            result.uncertain
              ? t("uncertainInvitation")
              : t("invalidInvitation"),
          );
          setToken(null);
          return;
        }
      } else {
        const result = await portalAuth.verifyEmail({ query: { token } });
        if (result.error) {
          const unresolved = !result.error.status || result.error.status >= 500;
          setUnresolved(unresolved);
          setMessage(
            unresolved ? t("networkVerification") : t("invalidVerify"),
          );
          setToken(null);
          return;
        }
      }
      if (mode === "verify-email")
        setReturnTo(registrationReturn(document.cookie));
      setDone(true);
      setToken(null);
    } catch {
      setUnresolved(true);
      setMessage(
        mode === "invitation"
          ? t("networkInvitation")
          : t("networkVerification"),
      );
      setToken(null);
    } finally {
      guard.current = false;
      setPending(false);
    }
  }
  if (mode === "reset-password")
    return (
      <AuthForm
        mode={mode}
        token={token ?? undefined}
        onTokenResolved={() => setToken(null)}
      />
    );
  if (done)
    return (
      <div className="space-y-4">
        <p role="status">
          {mode === "invitation" ? t("connected") : t("verified")}
        </p>
        <Link
          className={buttonVariants()}
          href={
            mode === "invitation"
              ? "/portal/viewings"
              : "/portal/login?returnTo=" + encodeURIComponent(returnTo)
          }
        >
          {mode === "invitation" ? t("viewings") : t("signIn")}
        </Link>
      </div>
    );
  if (mode === "invitation" && !clientEmail)
    return (
      <div className="space-y-4">
        <p>{t("inviteInstructions")}</p>
        <div className="flex flex-wrap gap-2">
          <Link href="/portal/login" className={buttonVariants()}>
            {t("signIn")}
          </Link>
          <Link
            href="/portal/register"
            className={buttonVariants({ variant: "outline" })}
          >
            {t("create")}
          </Link>
        </div>
      </div>
    );
  return (
    <div className="space-y-4">
      {message && (
        <Alert variant="destructive">
          <AlertDescription>{message}</AlertDescription>
        </Alert>
      )}
      {token ? (
        <>
          <p className="break-words text-sm">
            {mode === "invitation"
              ? t.rich("connectQuestion", {
                  email: (chunks) => <bdi dir="ltr">{chunks}</bdi>,
                  address: clientEmail ?? "",
                })
              : t("verifyQuestion")}
          </p>
          <Button disabled={pending} aria-busy={pending} onClick={confirm}>
            {pending
              ? t("wait")
              : mode === "invitation"
                ? t("confirm")
                : t("verify")}
          </Button>
        </>
      ) : mode === "verify-email" ? (
        <AuthForm mode={mode} />
      ) : (
        <>
          <p>{message ? "" : t("openOriginal")}</p>
          <Link
            className={buttonVariants({ variant: "outline" })}
            href="/portal/viewings"
          >
            {t("viewings")}
          </Link>
        </>
      )}
    </div>
  );
}
