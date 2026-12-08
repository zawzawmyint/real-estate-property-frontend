"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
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
  if (!link) return <p role="status">Opening your link…</p>;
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
  const [token, setToken] = useState(initialToken);
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);
  const [message, setMessage] = useState(
    verificationError
      ? "This verification link has expired or is invalid. Request a new email below."
      : "",
  );
  const [returnTo, setReturnTo] = useState(accountHome);
  const guard = useRef(false);
  async function confirm() {
    if (!token || guard.current) return;
    guard.current = true;
    setPending(true);
    setMessage("");
    try {
      if (mode === "invitation") {
        const result = await acceptInvitation(token);
        if (!result.ok) {
          setMessage(
            result.uncertain
              ? "We couldn’t confirm the connection. Check My viewings or contact your agent before reopening this invitation."
              : "This invitation can’t be used with this account. Contact your agent for a new invitation.",
          );
          setToken(null);
          return;
        }
      } else {
        const result = await portalAuth.verifyEmail({ query: { token } });
        if (result.error) {
          setMessage(
            "This verification link has expired or is invalid. Request a new email below.",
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
      setMessage(
        mode === "invitation"
          ? "We couldn’t confirm the connection. Contact your agent before reopening this invitation."
          : "We couldn’t confirm verification. Try signing in or request a new email.",
      );
      setToken(null);
    } finally {
      guard.current = false;
      setPending(false);
    }
  }
  if (mode === "reset-password")
    return <AuthForm mode={mode} token={token ?? undefined} />;
  if (done)
    return (
      <div className="space-y-4">
        <p role="status">
          {mode === "invitation"
            ? "Your account is connected."
            : "Your email address is verified."}
        </p>
        <Link
          className={buttonVariants()}
          href={
            mode === "invitation"
              ? "/portal/viewings"
              : "/portal/login?returnTo=" + encodeURIComponent(returnTo)
          }
        >
          {mode === "invitation" ? "My viewings" : "Sign in"}
        </Link>
      </div>
    );
  if (mode === "invitation" && !clientEmail)
    return (
      <div className="space-y-4">
        <p>
          Sign in with the email address your agent invited. Then reopen the
          link in your invitation email to confirm the connection.
        </p>
        <div className="flex flex-wrap gap-2">
          <Link href="/portal/login" className={buttonVariants()}>
            Sign in
          </Link>
          <Link
            href="/portal/register"
            className={buttonVariants({ variant: "outline" })}
          >
            Create an account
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
              ? "Connect " +
                clientEmail +
                " to the viewings your agent arranged?"
              : "Confirm that this email address belongs to you."}
          </p>
          <Button disabled={pending} aria-busy={pending} onClick={confirm}>
            {pending
              ? "Please wait…"
              : mode === "invitation"
                ? "Confirm connection"
                : "Verify email"}
          </Button>
        </>
      ) : mode === "verify-email" ? (
        <AuthForm mode={mode} />
      ) : (
        <>
          <p>
            {message
              ? ""
              : "Open the original invitation from your agent to continue."}
          </p>
          <Link
            className={buttonVariants({ variant: "outline" })}
            href="/portal/viewings"
          >
            My viewings
          </Link>
        </>
      )}
    </div>
  );
}
