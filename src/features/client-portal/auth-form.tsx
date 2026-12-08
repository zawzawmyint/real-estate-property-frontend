"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition, type FormEvent } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { TextField } from "@/components/forms/fields";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { SubmitButton } from "@/components/ui/submit-button";
import { useClientReady } from "@/lib/use-client-ready";
import { portalAuth } from "./native-client";
import { accountHome, authSchema, type AuthMode } from "./input";
import { rememberRegistrationReturn } from "./registration-return";

const labels = {
  register: "Create account",
  login: "Sign in",
  "verify-email": "Resend verification email",
  "forgot-password": "Send reset email",
  "reset-password": "Reset password",
};
const notices = {
  register: "Check your inbox for a verification link before signing in.",
  "verify-email":
    "If this address needs verification, a new link will be sent.",
  "forgot-password":
    "If an account uses this address, a password reset link will be sent.",
  "reset-password":
    "Your password has been reset. Sign in with your new password.",
};
const textLink =
  "inline-flex min-h-11 items-center text-sm font-medium text-primary underline underline-offset-4";
export function AuthForm({
  mode,
  returnTo = accountHome,
  token,
}: {
  mode: AuthMode;
  returnTo?: string;
  token?: string;
}) {
  const router = useRouter();
  const ready = useClientReady();
  const guard = useRef(false);
  const [pending, startTransition] = useTransition();
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const form = useForm({
    resolver: zodResolver(authSchema(mode)),
    defaultValues: { name: "", email: "", password: "" },
  });
  const hasPassword =
    mode === "login" || mode === "register" || mode === "reset-password";
  const validReset = mode !== "reset-password" || Boolean(token);
  const loginHref = "/portal/login?returnTo=" + encodeURIComponent(returnTo);
  const busy = pending || form.formState.isSubmitting;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!ready || guard.current || busy || !validReset) return;
    guard.current = true;
    const fields = new FormData(event.currentTarget);
    for (const field of ["name", "email", "password"] as const)
      if (fields.has(field)) form.setValue(field, String(fields.get(field)));
    setError("");
    setNotice("");
    try {
      await form.handleSubmit(async (values) => {
        const email = values.email ?? "",
          password = values.password ?? "";
        let result;
        switch (mode) {
          case "register":
            result = await portalAuth.signUp.email({
              name: values.name ?? "",
              email,
              password,
            });
            break;
          case "login":
            result = await portalAuth.signIn.email({ email, password });
            break;
          case "forgot-password":
            result = await portalAuth.requestPasswordReset({ email });
            break;
          case "verify-email":
            result = await portalAuth.sendVerificationEmail({ email });
            break;
          case "reset-password":
            result = await portalAuth.resetPassword({
              token,
              newPassword: password,
            });
            break;
        }
        if (result.error) {
          if (result.error.status === 429)
            setError("Too many attempts. Please wait before trying again.");
          else if (mode === "login")
            setError(
              result.error.code === "EMAIL_NOT_VERIFIED"
                ? "Verify your email before signing in."
                : "Check your email and password and try again.",
            );
          else if (mode === "reset-password")
            setError(
              "This reset link may have expired. Request a new email below.",
            );
          else setError("We couldn’t complete your request. Please try again.");
          return;
        }
        if (mode === "login") {
          rememberRegistrationReturn();
          startTransition(() => {
            router.replace(returnTo);
            router.refresh();
          });
          return;
        }
        if (mode === "register") rememberRegistrationReturn(returnTo);
        form.resetField("password");
        setNotice(notices[mode]);
        setDone(mode === "register" || mode === "reset-password");
      })();
    } catch {
      setError(
        "We couldn’t confirm your request. Check your connection and try again.",
      );
    } finally {
      guard.current = false;
    }
  }
  return (
    <div className="space-y-4">
      {!validReset && (
        <Alert variant="destructive">
          <AlertDescription>
            Open the link in your password reset email, or request a new one
            below.
          </AlertDescription>
        </Alert>
      )}
      {validReset && !done && (
        <form
          method="post"
          noValidate
          onSubmit={submit}
          className="space-y-4"
          aria-busy={busy}
        >
          {mode === "register" && (
            <TextField
              id="client-name"
              label="Full name"
              autoComplete="name"
              maxLength={120}
              error={form.formState.errors.name?.message}
              {...form.register("name")}
            />
          )}
          {mode !== "reset-password" && (
            <TextField
              id="client-email"
              label="Email address"
              type="email"
              autoComplete="email"
              maxLength={254}
              error={form.formState.errors.email?.message}
              {...form.register("email")}
            />
          )}
          {hasPassword && (
            <TextField
              id="client-password"
              label={mode === "reset-password" ? "New password" : "Password"}
              type="password"
              autoComplete={
                mode === "login" ? "current-password" : "new-password"
              }
              maxLength={128}
              help={
                mode === "login" ? undefined : "Use at least 12 characters."
              }
              error={form.formState.errors.password?.message}
              {...form.register("password")}
            />
          )}
          <SubmitButton
            className="w-full"
            disabled={!ready}
            pending={busy}
            label={labels[mode]}
            pendingLabel="Please wait…"
          />
        </form>
      )}
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      {notice && (
        <p role="status" className="rounded-lg bg-muted p-3 text-sm">
          {notice}
        </p>
      )}
      <div className="flex flex-wrap gap-x-5 border-t border-border pt-1">
        {mode !== "login" && (
          <Link className={textLink} href={loginHref}>
            Sign in
          </Link>
        )}
        {mode === "login" && (
          <Link
            className={textLink}
            href={"/portal/register?returnTo=" + encodeURIComponent(returnTo)}
          >
            Create an account
          </Link>
        )}
        {(mode === "login" || mode === "reset-password") && (
          <Link className={textLink} href="/portal/forgot-password">
            {mode === "login" ? "Forgot password?" : "Request a new reset link"}
          </Link>
        )}
        {(mode === "login" || mode === "register") && (
          <Link className={textLink} href="/portal/verify-email">
            Resend verification email
          </Link>
        )}
      </div>
    </div>
  );
}
