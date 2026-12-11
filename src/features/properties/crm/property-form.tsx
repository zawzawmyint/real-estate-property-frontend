"use client";

import { useTranslations } from "next-intl";
import { useLocaleNavigationGuard } from "@/i18n/locale-navigation-guard";
import { Link } from "@/i18n/navigation";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "@/i18n/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { PropertyFormSection } from "./property-form-section";
import { PropertyFormFields, propertyFieldError } from "./property-form-fields";
import { PropertyLifecycleControls } from "./property-lifecycle-controls";
import { PropertyReadOnly } from "./property-read-only";
import type { StaffRole } from "@/lib/auth/roles";
import { useClientReady } from "@/lib/use-client-ready";
import {
  createProperty,
  deleteProperty,
  updateProperty,
} from "../data/actions";
import { PropertyApiError } from "../data/request";
import { getProperty } from "../data/queries";
import {
  type PatchProperty,
  type StaffProperty,
  type PropertyActionError,
} from "../data/types";
import {
  propertyFormDefaults,
  propertyFormSchema,
  publishingRequirements,
  toPropertyInput,
  toPropertyPatch,
  type PropertyFormValues,
} from "../data/input";
import { PropertyPhotos } from "./property-photos";

type Intent = "save" | "publish";

export function PropertyForm({
  initialProperty,
  role,
}: {
  initialProperty?: StaffProperty;
  role: StaffRole;
}) {
  const router = useRouter();
  const t = useTranslations("public.propertyForm");
  const fields = useTranslations("public.propertyFields");
  const ready = useClientReady();
  const [property, setProperty] = useState(initialProperty);
  const [message, setMessage] = useState("");
  const [feedback, setFeedback] = useState("");
  const [photosBusy, setPhotosBusy] = useState(false);
  const [actionLabel, setActionLabel] = useState(t("saving"));
  const [uncertainCreate, setUncertainCreate] = useState(false);
  const [unresolved, setUnresolved] = useState<"update" | "delete">();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [photosError, setPhotosError] = useState("");
  const [isPending, startTransition] = useTransition();
  const guard = useRef(false);
  const intent = useRef<Intent>("save");

  const form = useForm<
    z.input<typeof propertyFormSchema>,
    unknown,
    PropertyFormValues
  >({
    resolver: zodResolver(propertyFormSchema),
    defaultValues: propertyFormDefaults(initialProperty),
  });
  const {
    handleSubmit,
    setError,
    clearErrors,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = form;

  const pending = isPending || isSubmitting || photosBusy;
  useLocaleNavigationGuard({
    dirty: isDirty,
    pending,
    uncertain: uncertainCreate || Boolean(unresolved),
  });
  const archived = property?.publishingState === "archived";
  const readOnly = role === "agent";

  function failed(
    error: PropertyActionError,
    operation: "update" | "delete" = "update",
  ) {
    const key =
      error.code === "INVALID_ORIGIN"
        ? "origin"
        : error.status === 401
          ? "session"
          : error.status === 403
            ? "forbidden"
            : error.status === 404
              ? "notFound"
              : error.code === "VALIDATION_ERROR"
                ? "backendValidation"
                : "requestFailed";
    const text = t(error.uncertain ? "actionUncertain" : key);
    setMessage(
      error.requestId
        ? `${text} ${t("requestId", { id: error.requestId })}`
        : text,
    );

    if (error.uncertain) {
      if (property) setUnresolved(operation);
      else setUncertainCreate(true);
    }

    for (const name of Object.keys(error.fieldErrors ?? {})) {
      const field = name === "priceFils" ? "price" : name;

      if (Object.hasOwn(propertyFormSchema.shape, field))
        setError(field as keyof PropertyFormValues, {
          message: "invalid",
        });
    }
  }

  function saved(result: StaffProperty, text: string) {
    setProperty(result);
    reset(propertyFormDefaults(result));
    setFeedback(text);
    setMessage("");
    startTransition(() => router.refresh());
  }

  async function save(values: PropertyFormValues) {
    const publishing =
      intent.current === "publish" || property?.publishingState === "published";

    if (publishing) {
      const requirements = publishingRequirements(
        values,
        property?.photos.length ?? 0,
      );

      if (
        Object.keys(requirements).length ||
        (intent.current === "publish" && property?.availability !== "available")
      ) {
        for (const key of Object.keys(requirements)) {
          if (key === "photos") setPhotosError(t("photosRequired"));
          else
            setError(key as keyof PropertyFormValues, {
              message: "requiredToPublish",
            });
        }

        setMessage(
          intent.current === "publish" && property?.availability !== "available"
            ? t("availabilityRequired")
            : t("publishRequired"),
        );
        guard.current = false;
        return;
      }
    }

    startTransition(async () => {
      let navigating = false;

      try {
        if (property) {
          const result = await updateProperty(property.id, {
            ...toPropertyPatch(values, form.formState.defaultValues ?? {}),
            ...(intent.current === "publish"
              ? { publishingState: "published" }
              : {}),
          });

          if (!result.ok) {
            failed(result.error);
            return;
          }

          saved(
            result.data,
            intent.current === "publish" ? t("published") : t("saved"),
          );
        } else {
          const result = await createProperty(toPropertyInput(values));

          if (!result.ok) {
            failed(result.error);
            return;
          }

          navigating = true;
          startTransition(() => {
            router.replace(`/crm/properties/${result.data.id}/edit`);
          });
        }
      } catch {
        // A dropped action response may follow a committed write.
        if (property) setUnresolved("update");
        else setUncertainCreate(true);

        setMessage(t(property ? "actionUncertain" : "saveUncertain"));
      } finally {
        if (!navigating) guard.current = false;
      }
    });
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (
      !ready ||
      guard.current ||
      pending ||
      readOnly ||
      archived ||
      uncertainCreate ||
      unresolved
    )
      return;

    guard.current = true;
    setActionLabel(
      intent.current === "publish" ? t("publishing") : t("saving"),
    );
    setMessage("");
    setFeedback("");
    setPhotosError("");
    clearErrors();

    const fields = new FormData(event.currentTarget);

    // Preserve autofill and password-manager style native input changes.
    for (const key of Object.keys(
      propertyFormSchema.shape,
    ) as (keyof PropertyFormValues)[]) {
      if (key !== "featured")
        form.setValue(key, String(fields.get(key) ?? "") as never, {
          shouldDirty: true,
        });
    }

    form.setValue("featured", fields.get("featured") === "on", {
      shouldDirty: true,
    });
    await handleSubmit(save, () => {
      guard.current = false;
      setMessage(t("invalid"));
    })(event);
  }

  async function transitionProperty(patch: PatchProperty, text: string) {
    if (!property || guard.current || pending || unresolved) return;
    if (isDirty) {
      setMessage(t("saveFirst"));
      return;
    }

    guard.current = true;
    setActionLabel(
      patch.publishingState === "archived"
        ? t("archiving")
        : patch.publishingState === "draft"
          ? property.publishingState === "archived"
            ? t("restoring")
            : t("unpublishing")
          : t("savingAvailability"),
    );
    setMessage("");
    setFeedback("");
    startTransition(async () => {
      try {
        const result = await updateProperty(property.id, patch);

        if (!result.ok) {
          failed(result.error);
          return;
        }

        saved(result.data, text);
      } catch {
        setUnresolved("update");
        setMessage(t("actionUncertain"));
      } finally {
        guard.current = false;
      }
    });
  }

  async function remove() {
    if (!property || guard.current || pending || unresolved) return;

    guard.current = true;
    setActionLabel(t("deleting"));
    startTransition(async () => {
      try {
        const result = await deleteProperty(property.id);

        if (!result.ok) {
          setConfirmOpen(false);
          if (result.error.code === "DEAL_REFERENCE_EXISTS") {
            setMessage(t("deals"));
            return;
          }
          failed(result.error, "delete");
          return;
        }

        startTransition(() => {
          router.replace("/crm/properties");
        });
      } catch {
        setConfirmOpen(false);
        setUnresolved("delete");
        setMessage(t("deleteUncertain"));
      } finally {
        guard.current = false;
      }
    });
  }

  if (readOnly && property) return <PropertyReadOnly property={property} />;

  return (
    <form
      method="post"
      noValidate
      onSubmit={submit}
      className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_16rem]"
      aria-busy={!ready || pending}
    >
      <div className="min-w-0 space-y-6">
        {message && (
          <Alert variant="destructive">
            <AlertDescription>
              <p>{message}</p>
              {Object.keys(errors).length > 0 && (
                <ul className="mt-2 list-inside list-disc">
                  {Object.keys(errors).map((key) => (
                    <li key={key}>
                      <a href={`#property-${key}`} className="underline">
                        {fields(key)}:{" "}
                        {propertyFieldError(
                          fields,
                          t,
                          key as keyof PropertyFormValues,
                          errors[key as keyof PropertyFormValues]?.message,
                        )}
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </AlertDescription>
          </Alert>
        )}
        {feedback && (
          <Alert>
            <AlertDescription>
              <span role="status">{feedback}</span>
            </AlertDescription>
          </Alert>
        )}
        {uncertainCreate && (
          <Alert variant="destructive">
            <AlertDescription>
              {t.rich("uncertain", {
                link: (chunks) => (
                  <Link href="/crm/properties" className="underline">
                    {chunks}
                  </Link>
                ),
              })}
            </AlertDescription>
          </Alert>
        )}
        {archived && (
          <Alert>
            <AlertDescription>{t("archived")}</AlertDescription>
          </Alert>
        )}
        <PropertyFormFields
          form={form}
          pending={pending}
          disabled={
            !ready ||
            pending ||
            Boolean(archived) ||
            uncertainCreate ||
            Boolean(unresolved)
          }
        />
        <PropertyFormSection title={t("photos")}>
          {property ? (
            <PropertyPhotos
              property={property}
              validationError={photosError}
              disabled={
                !ready || pending || Boolean(archived) || Boolean(unresolved)
              }
              onChange={setProperty}
              onBusyChange={setPhotosBusy}
            />
          ) : (
            <p className="text-sm text-muted-foreground">
              {t("saveDraftFirst")}
            </p>
          )}
        </PropertyFormSection>
      </div>
      <PropertyLifecycleControls
        property={property}
        role={role}
        pending={!ready || pending}
        pendingLabel={!ready || photosBusy ? undefined : actionLabel}
        mutationLocked={uncertainCreate || Boolean(unresolved)}
        confirmOpen={confirmOpen}
        onConfirmOpenChange={setConfirmOpen}
        onSaveIntent={() => {
          intent.current = "save";
        }}
        onPublishIntent={() => {
          intent.current = "publish";
        }}
        onTransition={transitionProperty}
        onDelete={remove}
        onReload={async () => {
          if (!property || guard.current || pending) return;

          guard.current = true;
          setActionLabel(t("reloading"));
          setMessage("");
          setFeedback("");
          startTransition(async () => {
            try {
              saved(await getProperty(property.id), t("refreshed"));
              setUnresolved(undefined);
            } catch (error) {
              if (
                unresolved === "delete" &&
                error instanceof PropertyApiError &&
                error.status === 404
              ) {
                startTransition(() => router.replace("/crm/properties"));
              } else setMessage(t("refreshFailed"));
            } finally {
              guard.current = false;
            }
          });
        }}
      />
    </form>
  );
}
