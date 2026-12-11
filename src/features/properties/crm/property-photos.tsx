"use client";

import { useLocale, useTranslations } from "next-intl";
import { useLocaleNavigationGuard } from "@/i18n/locale-navigation-guard";
import { useRef, useState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Input } from "@/components/ui/input";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { getProperty } from "../data/queries";
import {
  removePropertyPhoto,
  reorderPropertyPhotos,
  uploadPropertyPhoto,
} from "../data/actions";
import { type StaffProperty, type PropertyActionResult } from "../data/types";
import {
  isValidPropertyPhoto,
  propertyPhotoMimeTypes,
} from "../data/photo-input";
import { propertyContent } from "../shared/property-content";
import { PropertyImage } from "../shared/property-image";

export function PropertyPhotos({
  property,
  disabled,
  onChange,
  onBusyChange,
  validationError,
}: {
  property: StaffProperty;
  disabled: boolean;
  onChange: (property: StaffProperty) => void;
  onBusyChange: (busy: boolean) => void;
  validationError?: string;
}) {
  const title = propertyContent(property.title, property.titleAr, useLocale());
  const guard = useRef(false);
  const t = useTranslations("public.propertyPhotos");
  const input = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState("");
  const [progress, setProgress] = useState("");
  const [busy, setBusy] = useState(false);
  const [needsRefresh, setNeedsRefresh] = useState(false);

  const locked = disabled || busy || needsRefresh;
  useLocaleNavigationGuard({ pending: busy, uncertain: needsRefresh });

  async function action(
    operation: () => Promise<PropertyActionResult<StaffProperty>>,
    pendingLabel: string,
    success: string,
  ) {
    if (disabled || guard.current || needsRefresh) return;

    guard.current = true;
    setBusy(true);
    onBusyChange(true);
    setMessage("");
    setProgress(pendingLabel);

    try {
      const result = await operation();

      if (!result.ok) throw new Error(result.error.message);

      onChange(await getProperty(property.id));
      setProgress(success);
    } catch {
      setProgress(t("stopped"));
      try {
        onChange(await getProperty(property.id));
      } catch {
        setNeedsRefresh(true);
      }

      setMessage(t("failed"));
    } finally {
      guard.current = false;
      setBusy(false);
      onBusyChange(false);
    }
  }

  async function refreshSavedPhotos() {
    if (disabled || guard.current) return;

    guard.current = true;
    setBusy(true);
    onBusyChange(true);
    setProgress(t("refreshing"));

    try {
      onChange(await getProperty(property.id));
      setNeedsRefresh(false);
      setMessage("");
      setProgress(t("refreshed"));
    } catch {
      setProgress(t("refreshStopped"));
      setMessage(t("unavailable"));
    } finally {
      guard.current = false;
      setBusy(false);
      onBusyChange(false);
    }
  }

  async function upload(files: FileList | null) {
    if (!files?.length || disabled || guard.current || needsRefresh) return;

    const selected = Array.from(files);

    if (property.photos.length + selected.length > 12) {
      setMessage(t("limit"));
      return;
    }

    const invalid = selected.find((file) => !isValidPropertyPhoto(file));

    if (invalid) {
      setMessage(t("fileType"));

      if (input.current) input.current.value = "";

      return;
    }

    guard.current = true;
    setBusy(true);
    onBusyChange(true);
    setMessage("");

    try {
      for (let index = 0; index < selected.length; index++) {
        const file = selected[index];

        if (!file) continue;

        setProgress(
          t("uploading", { number: index + 1, total: selected.length }),
        );

        const result = await uploadPropertyPhoto(property.id, file);

        if (!result.ok) throw new Error(result.error.message);

        onChange(await getProperty(property.id));
      }

      setProgress(t("uploaded", { count: selected.length }));
    } catch {
      setProgress(t("uploadStopped"));

      try {
        onChange(await getProperty(property.id));
      } catch {
        setNeedsRefresh(true);
      }

      setMessage(t("uploadFailed"));
    } finally {
      if (input.current) input.current.value = "";

      guard.current = false;
      setBusy(false);
      onBusyChange(false);
    }
  }

  function move(index: number, destination: number) {
    const ids = property.photos.map((photo) => photo.id);
    const [id] = ids.splice(index, 1);

    if (!id) return;

    ids.splice(destination, 0, id);
    void action(
      () => reorderPropertyPhotos(property.id, ids),
      t("savingOrder"),
      t("orderSaved"),
    );
  }

  return (
    <div className="space-y-5">
      <p className="text-sm leading-6 text-muted-foreground">
        {t("publicNotice")}
      </p>
      <Field>
        <FieldLabel htmlFor="property-photos">{t("add")}</FieldLabel>
        <Input
          ref={input}
          id="property-photos"
          aria-invalid={Boolean(validationError)}
          aria-describedby={
            validationError ? "property-photos-error" : undefined
          }
          type="file"
          accept={propertyPhotoMimeTypes.join(",")}
          multiple
          disabled={locked || property.photos.length >= 12}
          onChange={(event) => void upload(event.target.files)}
        />
        {validationError && (
          <FieldError id="property-photos-error">{validationError}</FieldError>
        )}
      </Field>
      <p
        role="status"
        aria-live="polite"
        className="flex items-center gap-2 text-sm text-muted-foreground"
      >
        {busy && <Spinner className="size-5 shrink-0 text-primary" />}
        {progress || t("progress", { count: property.photos.length })}
      </p>
      {message && (
        <Alert variant="destructive">
          <AlertDescription>{message}</AlertDescription>
        </Alert>
      )}
      {needsRefresh && (
        <Button
          type="button"
          variant="outline"
          disabled={disabled || busy}
          aria-busy={busy}
          onClick={() => void refreshSavedPhotos()}
        >
          {t("refresh")}
        </Button>
      )}
      <ol className="grid gap-4 sm:grid-cols-2">
        {property.photos.map((photo, index) => (
          <li
            key={photo.id}
            className="overflow-hidden rounded-xl border border-border bg-card"
          >
            <PropertyImage
              photo={photo}
              alt={t("photo", { title: title.text, number: index + 1 })}
              className="aspect-[4/3] w-full"
            />
            <div className="space-y-2 p-3">
              <p className="text-sm font-medium">
                {index === 0 ? t("cover") : t("named", { number: index + 1 })}
              </p>
              <div className="flex flex-wrap gap-2">
                {index > 0 && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={locked}
                    onClick={() => move(index, 0)}
                  >
                    {t("setCover")}
                  </Button>
                )}
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  aria-label={t("moveEarlier", { number: index + 1 })}
                  disabled={locked || index === 0}
                  onClick={() => move(index, index - 1)}
                >
                  {t("earlier")}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  aria-label={t("moveLater", { number: index + 1 })}
                  disabled={locked || index === property.photos.length - 1}
                  onClick={() => move(index, index + 1)}
                >
                  {t("later")}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="destructive"
                  disabled={
                    locked ||
                    (property.publishingState === "published" &&
                      property.photos.length === 1)
                  }
                  onClick={() =>
                    void action(
                      () => removePropertyPhoto(property.id, photo.id),
                      t("removing", { number: index + 1 }),
                      t("removed"),
                    )
                  }
                  aria-label={t("removeNamed", { number: index + 1 })}
                >
                  {t("remove")}
                </Button>
              </div>
            </div>
          </li>
        ))}
      </ol>
      {property.publishingState === "published" &&
        property.photos.length === 1 && (
          <p className="text-sm text-muted-foreground">{t("last")}</p>
        )}
    </div>
  );
}
