"use client";
import { useTranslations } from "next-intl";
import { useLocaleNavigationGuard } from "@/i18n/locale-navigation-guard";
import { Link } from "@/i18n/navigation";
import { useRef, useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { TextField, TextareaField } from "@/components/forms/fields";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { SubmitButton } from "@/components/ui/submit-button";
import { useClientReady } from "@/lib/use-client-ready";
import { inquiryFormSchema, type InquiryValues } from "../data/input";
import { sendInquiry } from "../data/actions";
import { receiptAfterFailure } from "../data/submissions";
export function PropertyInquiryCard({ propertyId }: { propertyId: string }) {
  const ready = useClientReady();
  const t = useTranslations("public.propertyInquiry");
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [uncertain, setUncertain] = useState(false);
  const [editConfirmation, setEditConfirmation] = useState(false);
  const [retryAt, setRetryAt] = useState<number>();
  const guard = useRef(false);
  const receipt = useRef<{ id: string; values: InquiryValues } | undefined>(
    undefined,
  );
  const summary = useRef<HTMLDivElement>(null);
  const form = useForm<InquiryValues>({
    resolver: zodResolver(inquiryFormSchema),
    defaultValues: { name: "", phone: "", email: "", message: "" },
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
  async function save(values: InquiryValues) {
    if (!receipt.current) receipt.current = { id: crypto.randomUUID(), values };
    const saved = receipt.current;
    startTransition(async () => {
      try {
        const result = await sendInquiry(propertyId, {
          submissionId: saved.id,
          name: saved.values.name,
          phone: saved.values.phone || null,
          email: saved.values.email || null,
          message: saved.values.message || null,
        });
        if (result.ok) {
          setSuccess(true);
          setUncertain(false);
          return;
        }
        receipt.current = receiptAfterFailure(
          receipt.current,
          uncertain,
          result.error,
        );
        if (result.error.status === 404) {
          setUnavailable(true);
          setMessage(t("unavailable"));
        } else if (result.error.status === 429) {
          const seconds = result.error.retryAfter || 900;
          setRetryAt(Date.now() + seconds * 1000);
          setMessage(t("retryMinutes", { count: Math.ceil(seconds / 60) }));
        } else {
          setMessage(
            result.error.requestId
              ? t(result.error.uncertain ? "uncertain" : "failed") +
                  " " +
                  t("requestId", { id: result.error.requestId })
              : t(result.error.uncertain ? "uncertain" : "failed"),
          );
          if (result.error.uncertain) setUncertain(true);
        }
        requestAnimationFrame(() => summary.current?.focus());
      } catch {
        setUncertain(true);
        setMessage(t("uncertain"));
      } finally {
        guard.current = false;
      }
    });
  }
  return (
    <aside className="property-inquiry-card" aria-labelledby="inquiry-heading">
      <h2 id="inquiry-heading" className="display-heading text-2xl">
        {t("title")}
      </h2>
      <p className="mt-2 mb-5 text-sm leading-6 text-muted-foreground">
        {t("description")}
      </p>
      {success ? (
        <div role="status" className="space-y-3 py-4">
          <p className="font-semibold">{t("thanks")}</p>
          <p className="text-sm text-muted-foreground">{t("received")}</p>
        </div>
      ) : (
        <form
          noValidate
          className="space-y-4"
          aria-busy={busy}
          onSubmit={async (event) => {
            event.preventDefault();
            if (guard.current || busy || !ready || unavailable) return;
            if (retryAt && Date.now() < retryAt) {
              setMessage(
                t("retryAfter", {
                  time: new Date(retryAt).toLocaleTimeString("en-GB", {
                    timeZone: "Asia/Dubai",
                    hour: "2-digit",
                    minute: "2-digit",
                  }),
                }),
              );
              return;
            }
            guard.current = true;
            setMessage("");
            if (uncertain && receipt.current) {
              await save(receipt.current.values);
              return;
            }
            if (!uncertain) {
              const data = new FormData(event.currentTarget);
              for (const key of ["name", "phone", "email", "message"] as const)
                form.setValue(key, String(data.get(key) || ""), {
                  shouldDirty: true,
                });
            }
            await form.handleSubmit(save, () => {
              guard.current = false;
              setMessage(t("invalid"));
              requestAnimationFrame(() => summary.current?.focus());
            })(event);
          }}
        >
          {message && (
            <div ref={summary} tabIndex={-1}>
              <Alert variant="destructive">
                <AlertDescription>
                  {message}
                  {Object.keys(errors).length > 0 && (
                    <ul className="mt-2 list-inside list-disc">
                      {Object.entries(errors).map(([key]) => (
                        <li key={key}>
                          <a href={`#inquiry-${key}`} className="underline">
                            {t(`${key}Error`)}
                          </a>
                        </li>
                      ))}
                    </ul>
                  )}
                  {unavailable && (
                    <p className="mt-2">
                      <Link
                        href="/properties?purpose=sale"
                        className="underline"
                      >
                        {t("browse")}
                      </Link>
                    </p>
                  )}
                </AlertDescription>
              </Alert>
            </div>
          )}
          {(["name", "phone", "email"] as const).map((key) => (
            <TextField
              key={key}
              id={`inquiry-${key}`}
              label={t(key)}
              {...register(key)}
              type={
                key === "phone" ? "tel" : key === "email" ? "email" : "text"
              }
              autoComplete={key === "phone" ? "tel" : key}
              dir={key === "name" ? "auto" : "ltr"}
              disabled={!ready || busy || uncertain}
              error={errors[key] ? t(`${key}Error`) : undefined}
              help={key === "phone" ? t("phoneHelp") : undefined}
              maxLength={
                key === "name" ? 120 : key === "email" ? 254 : undefined
              }
            />
          ))}
          <TextareaField
            id="inquiry-message"
            label={t("message")}
            {...register("message")}
            rows={3}
            maxLength={2000}
            disabled={!ready || busy || uncertain}
            error={errors.message ? t("messageError") : undefined}
          />
          <p className="text-xs leading-5 text-muted-foreground">
            {t("privacy")}
          </p>
          <SubmitButton
            className="w-full"
            pending={busy}
            label={uncertain ? t("retry") : t("submit")}
            pendingLabel={t("sending")}
            disabled={!ready || unavailable}
          />
          {uncertain && (
            <Button
              variant="outline"
              className="w-full"
              disabled={!ready || busy}
              onClick={() => setEditConfirmation(true)}
            >
              {t("edit")}
            </Button>
          )}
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
                  document.getElementById("inquiry-name")?.focus(),
                );
              }}
            >
              {t("editConfirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </aside>
  );
}
