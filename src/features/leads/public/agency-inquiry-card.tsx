"use client";

import { useTranslations } from "next-intl";
import { useLocaleNavigationGuard } from "@/i18n/locale-navigation-guard";
import { useEffect, useRef, useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  TextField,
  SelectField,
  TextareaField,
} from "@/components/forms/fields";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { useClientReady } from "@/lib/use-client-ready";
import {
  agencyInquiryFormSchema,
  type AgencyInquiryValues,
  type AgencyInquiryFormInput,
} from "../data/input";
import { sendAgencyInquiry } from "../data/actions";
import { receiptAfterFailure } from "../data/submissions";

const initialValues: AgencyInquiryFormInput = {
  name: "",
  phone: "",
  email: "",
  purpose: "",
  message: "",
};

export function AgencyInquiryCard({
  isDemo = null,
  showDemoNotice = true,
  presentation = "contact",
}: {
  isDemo?: boolean | null;
  showDemoNotice?: boolean;
  presentation?: "contact" | "directory";
}) {
  const ready = useClientReady();
  const t = useTranslations("public.agencyInquiry");
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);
  const [uncertain, setUncertain] = useState(false);
  const [editConfirmation, setEditConfirmation] = useState(false);
  const [retryAt, setRetryAt] = useState<number>();
  const [retrySeconds, setRetrySeconds] = useState(0);
  const guard = useRef(false);
  const receipt = useRef<
    { id: string; values: AgencyInquiryValues } | undefined
  >(undefined);
  const summary = useRef<HTMLDivElement>(null);
  const successRef = useRef<HTMLDivElement>(null);
  const form = useForm<AgencyInquiryFormInput, unknown, AgencyInquiryValues>({
    resolver: zodResolver(agencyInquiryFormSchema),
    shouldFocusError: false,
    defaultValues: initialValues,
  });
  const {
    register,
    formState: { errors, isSubmitting, isDirty },
  } = form;
  const busy = pending || isSubmitting;
  useLocaleNavigationGuard({
    dirty: isDirty && !success,
    pending: busy,
    uncertain,
  });
  const directory = presentation === "directory";

  useEffect(() => {
    if (success) successRef.current?.focus();
  }, [success]);
  useEffect(() => {
    if (!retryAt) return;
    const timer = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((retryAt - Date.now()) / 1000));
      setRetrySeconds(remaining);
      if (remaining === 0) {
        setRetryAt(undefined);
        clearInterval(timer);
      }
    }, 500);
    return () => clearInterval(timer);
  }, [retryAt]);

  async function save(values: AgencyInquiryValues) {
    if (!receipt.current) receipt.current = { id: crypto.randomUUID(), values };
    const submitted = receipt.current;
    startTransition(async () => {
      try {
        const result = await sendAgencyInquiry({
          submissionId: submitted.id,
          name: submitted.values.name,
          purpose: submitted.values.purpose,
          phone: submitted.values.phone || null,
          email: submitted.values.email || null,
          message: submitted.values.message,
        });
        if (result.ok) {
          setSuccess(true);
          setUncertain(false);
          setMessage("");
          return;
        }
        receipt.current = receiptAfterFailure(
          receipt.current,
          uncertain,
          result.error,
        );
        if (uncertain || result.error.uncertain) {
          setUncertain(true);
          setMessage(t("uncertain"));
        } else
          setMessage(
            result.error.requestId
              ? t("failed") +
                  " " +
                  t("requestId", { id: result.error.requestId })
              : t(result.error.uncertain ? "uncertain" : "failed"),
          );
        if (result.error.status === 429) {
          const seconds = result.error.retryAfter || 900;
          setRetryAt(Date.now() + seconds * 1000);
          setRetrySeconds(seconds);
          setMessage(uncertain ? t("uncertainLimit") : t("limit"));
        }
        requestAnimationFrame(() => summary.current?.focus());
      } catch {
        setUncertain(true);
        setMessage(t("uncertain"));
        requestAnimationFrame(() => summary.current?.focus());
      } finally {
        guard.current = false;
      }
    });
  }

  function beginAnother() {
    receipt.current = undefined;
    guard.current = false;
    setSuccess(false);
    setUncertain(false);
    setMessage("");
    form.reset({ ...initialValues, purpose: undefined });
    requestAnimationFrame(() =>
      document.getElementById("agency-name")?.focus(),
    );
  }

  return (
    <section
      aria-labelledby="agency-inquiry-heading"
      aria-describedby={isDemo === null ? "agency-mode-notice" : undefined}
      className={
        directory
          ? "grid min-w-0 gap-7 rounded-xl border border-border bg-background p-5 sm:p-7 lg:grid-cols-[minmax(0,0.7fr)_minmax(0,1.7fr)] lg:gap-8"
          : "min-w-0"
      }
    >
      <div
        className={
          directory ? "min-w-0 lg:border-e lg:border-border lg:pe-8" : "min-w-0"
        }
      >
        <h2
          id="agency-inquiry-heading"
          className={
            directory
              ? "display-heading text-3xl leading-tight sm:text-4xl"
              : "display-heading max-w-xl text-4xl leading-tight sm:text-5xl"
          }
        >
          {directory ? t("directory") : t("contact")}
        </h2>
        <p className="mt-4 max-w-xl text-sm leading-7 text-muted-foreground">
          {directory ? t("directoryHelp") : t("contactHelp")}
        </p>
        {isDemo === null && (
          <p
            id="agency-mode-notice"
            className="mt-4 rounded-lg border border-border bg-background px-4 py-3 text-sm leading-6 text-muted-foreground"
          >
            {t("unverified")}
          </p>
        )}
        {isDemo && showDemoNotice && (
          <p className="mt-4 rounded-lg border border-border bg-background px-4 py-3 text-xs leading-6 text-muted-foreground">
            {t("demo")}
          </p>
        )}
      </div>
      {success ? (
        <div
          ref={successRef}
          role="status"
          tabIndex={-1}
          className={`${directory ? "" : "mt-8 "}min-w-0 rounded-xl border border-border bg-background p-6 outline-offset-4 focus-visible:outline-2 focus-visible:outline-ring`}
        >
          <span
            aria-hidden="true"
            className="mb-5 inline-flex size-12 items-center justify-center rounded-full bg-primary text-xl text-primary-foreground"
          >
            ✓
          </span>
          <h3 className="display-heading text-2xl">{t("received")}</h3>
          <p className="mt-3 text-sm leading-7 text-muted-foreground">
            {isDemo
              ? t("demoReceived")
              : isDemo === false
                ? t("liveReceived")
                : t("unknownReceived")}
          </p>
          <Button
            variant="outline"
            className="mt-6 bg-card"
            onClick={beginAnother}
          >
            {t("another")}
          </Button>
        </div>
      ) : (
        <form
          noValidate
          aria-busy={busy}
          className={directory ? "min-w-0 space-y-4" : "mt-8 min-w-0 space-y-6"}
          onSubmit={async (event) => {
            event.preventDefault();
            if (!ready || guard.current || busy || retrySeconds > 0) return;
            guard.current = true;
            setMessage("");
            if (uncertain && receipt.current) {
              await save(receipt.current.values);
              return;
            }
            const data = new FormData(event.currentTarget);
            for (const key of ["name", "phone", "email", "message"] as const)
              form.setValue(key, String(data.get(key) || ""), {
                shouldDirty: true,
              });
            form.setValue(
              "purpose",
              String(
                data.get("purpose") || "",
              ) as AgencyInquiryValues["purpose"],
            );
            await form.handleSubmit(save, () => {
              guard.current = false;
              setMessage(t("invalid"));
              requestAnimationFrame(() => summary.current?.focus());
            })(event);
          }}
        >
          {message && (
            <div
              ref={summary}
              tabIndex={-1}
              className="outline-offset-4 focus-visible:outline-2 focus-visible:outline-ring"
            >
              <Alert variant="destructive">
                <AlertDescription>
                  {message}
                  {Object.keys(errors).length > 0 && (
                    <ul className="mt-2 list-inside list-disc">
                      {Object.entries(errors).map(([key]) => (
                        <li key={key}>
                          <a
                            href={`#agency-${key}`}
                            className="underline underline-offset-4"
                          >
                            {t(`${key}Error`)}
                          </a>
                        </li>
                      ))}
                    </ul>
                  )}
                </AlertDescription>
              </Alert>
            </div>
          )}
          {retrySeconds > 0 && (
            <p role="status" className="text-sm text-primary">
              {t("retryIn", {
                time:
                  Math.floor(retrySeconds / 60) +
                  ":" +
                  String(retrySeconds % 60).padStart(2, "0"),
              })}
            </p>
          )}
          <fieldset
            disabled={!ready || busy || uncertain}
            className={directory ? "min-w-0 space-y-4" : "min-w-0 space-y-5"}
          >
            <legend className="sr-only">{t("details")}</legend>
            <div className="grid min-w-0 gap-4 sm:grid-cols-2">
              <TextField
                id="agency-name"
                label={t("name")}
                {...register("name")}
                autoComplete="name"
                dir="auto"
                required
                maxLength={120}
                error={errors.name ? t("nameError") : undefined}
              />
              {directory ? (
                <fieldset
                  className="min-w-0"
                  aria-describedby={
                    errors.purpose ? "agency-purpose-error" : undefined
                  }
                  aria-invalid={Boolean(errors.purpose)}
                >
                  <legend className="mb-2 text-sm font-semibold">
                    {t("purpose")}
                  </legend>
                  <div className="flex flex-wrap gap-x-6 gap-y-1">
                    {(
                      [
                        ["sale", t("buy")],
                        ["rent", t("rent")],
                      ] as const
                    ).map(([value, label]) => (
                      <label
                        key={value}
                        htmlFor={
                          value === "sale"
                            ? "agency-purpose"
                            : "agency-purpose-rent"
                        }
                        className="inline-flex min-h-11 cursor-pointer items-center gap-3 text-sm"
                      >
                        <input
                          id={
                            value === "sale"
                              ? "agency-purpose"
                              : "agency-purpose-rent"
                          }
                          type="radio"
                          {...register("purpose")}
                          value={value}
                          required
                          aria-describedby={
                            errors.purpose ? "agency-purpose-error" : undefined
                          }
                          className="size-5 shrink-0 accent-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring disabled:cursor-not-allowed"
                        />
                        {label}
                      </label>
                    ))}
                  </div>
                  <FieldError id="agency-purpose-error">
                    {errors.purpose ? t("purposeError") : undefined}
                  </FieldError>
                </fieldset>
              ) : (
                <SelectField
                  id="agency-purpose"
                  label={t("purpose")}
                  {...register("purpose")}
                  defaultValue=""
                  required
                  error={errors.purpose ? t("purposeError") : undefined}
                >
                  <option value="" disabled>
                    {t("choose")}
                  </option>
                  <option value="sale">{t("buyProperty")}</option>
                  <option value="rent">{t("rentProperty")}</option>
                </SelectField>
              )}
            </div>
            <div className="grid min-w-0 gap-4 sm:grid-cols-2">
              <TextField
                id="agency-phone"
                label={t("phone")}
                help={t("phoneHelp")}
                type="tel"
                dir="ltr"
                {...register("phone")}
                autoComplete="tel"
                aria-describedby="agency-contact-help"
                error={errors.phone ? t("phoneError") : undefined}
              />
              <TextField
                id="agency-email"
                label={t("email")}
                type="email"
                dir="ltr"
                {...register("email")}
                autoComplete="email"
                maxLength={254}
                aria-describedby="agency-contact-help"
                error={errors.email ? t("emailError") : undefined}
              />
            </div>
            <p
              id="agency-contact-help"
              className="text-xs leading-6 text-muted-foreground"
            >
              {isDemo === null ? t("contactRequired") : t("replyHelp")}
            </p>
            <TextareaField
              id="agency-message"
              label={t("message")}
              {...register("message")}
              rows={3}
              required
              maxLength={2000}
              placeholder={t("placeholder")}
              error={errors.message ? t("messageError") : undefined}
            />
          </fieldset>
          <div
            className={
              directory
                ? "grid items-start gap-4 sm:grid-cols-[auto_minmax(0,1fr)] sm:gap-x-6"
                : "space-y-5"
            }
          >
            <p
              className={
                directory
                  ? "max-w-xl text-xs leading-6 text-muted-foreground sm:col-start-2 sm:row-start-1 sm:border-s sm:border-border sm:ps-6"
                  : "max-w-xl text-xs leading-6 text-muted-foreground"
              }
            >
              {isDemo === null ? t("privacy") : t("responsePrivacy")}
              {isDemo ? t("demoPrivacy") : ""}
            </p>
            <SubmitButton
              pending={busy}
              label={uncertain ? t("retry") : t("submit")}
              pendingLabel={t("sending")}
              disabled={!ready || retrySeconds > 0}
              className={
                directory
                  ? "w-full sm:col-start-1 sm:row-start-1 sm:w-auto sm:min-w-44"
                  : "w-full"
              }
            />
            {uncertain && (
              <Button
                variant="outline"
                disabled={busy || !ready}
                className="w-full sm:col-span-full"
                onClick={() => setEditConfirmation(true)}
              >
                {t("edit")}
              </Button>
            )}
          </div>
        </form>
      )}
      <Dialog open={editConfirmation} onOpenChange={setEditConfirmation}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("newTitle")}</DialogTitle>
            <DialogDescription>{t("newHelp")}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setEditConfirmation(false)}
            >
              {t("keep")}
            </Button>
            <Button
              onClick={() => {
                receipt.current = undefined;
                setUncertain(false);
                setMessage("");
                setEditConfirmation(false);
                requestAnimationFrame(() =>
                  document.getElementById("agency-name")?.focus(),
                );
              }}
            >
              {t("editConfirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
