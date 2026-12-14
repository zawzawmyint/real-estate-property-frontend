"use client";
import { useTranslations } from "next-intl";
import { useLocaleNavigationGuard } from "@/i18n/locale-navigation-guard";
import { Link } from "@/i18n/navigation";
import { useRouter } from "@/i18n/navigation";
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

const textLink =
  "inline-flex min-h-11 items-center text-sm font-medium text-primary underline underline-offset-4";
export function AuthForm({
  mode,
  returnTo = accountHome,
  token,
  onTokenResolved,
}: {
  mode: AuthMode;
  returnTo?: string;
  token?: string;
  onTokenResolved?: () => void;
}) {
  const router = useRouter();
  const t = useTranslations("portal.auth");
  const notices = {
    register: t("registered"),
    "verify-email": t("verificationSent"),
    "forgot-password": t("resetSent"),
    "reset-password": t("resetDone"),
  };
  const ready = useClientReady();
  const guard = useRef(false);
  const [pending, startTransition] = useTransition();
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [uncertain, setUncertain] = useState(false);
  const form = useForm({
    resolver: zodResolver(authSchema(mode, t)),
    defaultValues: { name: "", email: "", password: "" },
  });
  const hasPassword =
    mode === "login" || mode === "register" || mode === "reset-password";
  const validReset = mode !== "reset-password" || Boolean(token);
  const loginHref = "/portal/login?returnTo=" + encodeURIComponent(returnTo);
  const busy = pending || form.formState.isSubmitting;
  useLocaleNavigationGuard({
    dirty: !done && form.formState.isDirty,
    uncertain,
    pending: busy,
    sensitiveToken: Boolean(token) && !done,
  });

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!ready || guard.current || busy || !validReset) return;
    guard.current = true;
    const fields = new FormData(event.currentTarget);
    for (const field of ["name", "email", "password"] as const)
      if (fields.has(field))
        form.setValue(field, String(fields.get(field)), { shouldDirty: true });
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
          const unresolved = !result.error.status || result.error.status >= 500;
          setUncertain(unresolved);
          if (unresolved) {
            setError(t("network"));
            return;
          }
          if (result.error.status === 429) setError(t("rateLimit"));
          else if (mode === "login")
            setError(
              result.error.code === "EMAIL_NOT_VERIFIED"
                ? t("unverified")
                : t("invalidCredentials"),
            );
          else if (mode === "reset-password") {
            setError(t("expiredReset"));
            onTokenResolved?.();
          } else setError(t("failed"));
          return;
        }
        setUncertain(false);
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
        if (mode === "reset-password") onTokenResolved?.();
      })();
    } catch {
      setUncertain(true);
      setError(t("network"));
    } finally {
      guard.current = false;
    }
  }
  return (
    <div className="space-y-4">
      {!validReset && !done && !error && (
        <Alert variant="destructive">
          <AlertDescription>{t("noReset")}</AlertDescription>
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
              label={t("name")}
              autoComplete="name"
              maxLength={120}
              error={form.formState.errors.name?.message}
              {...form.register("name")}
            />
          )}
          {mode !== "reset-password" && (
            <TextField
              id="client-email"
              label={t("email")}
              type="email"
              dir="ltr"
              autoComplete="email"
              maxLength={254}
              error={form.formState.errors.email?.message}
              {...form.register("email")}
            />
          )}
          {hasPassword && (
            <TextField
              id="client-password"
              label={
                mode === "reset-password" ? t("newPassword") : t("password")
              }
              type="password"
              autoComplete={
                mode === "login" ? "current-password" : "new-password"
              }
              maxLength={128}
              help={mode === "login" ? undefined : t("minPassword")}
              error={form.formState.errors.password?.message}
              {...form.register("password")}
            />
          )}
          <SubmitButton
            className="w-full"
            disabled={!ready}
            pending={busy}
            label={t(mode)}
            pendingLabel={t("wait")}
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
            {t("login")}
          </Link>
        )}
        {mode === "login" && (
          <Link
            className={textLink}
            href={"/portal/register?returnTo=" + encodeURIComponent(returnTo)}
          >
            {t("create")}
          </Link>
        )}
        {(mode === "login" || mode === "reset-password") && (
          <Link className={textLink} href="/portal/forgot-password">
            {mode === "login" ? t("forgot") : t("newReset")}
          </Link>
        )}
        {(mode === "login" || mode === "register") && (
          <Link
            className={textLink}
            href="/portal/verify-email"
            prefetch={false}
          >
            {t("verify-email")}
          </Link>
        )}
      </div>
    </div>
  );
}
