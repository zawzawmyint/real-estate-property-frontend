"use client";

import { useLocale, useTranslations } from "next-intl";
import { buttonVariants } from "@/components/ui/button-variants";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { SubmitButton } from "@/components/ui/submit-button";
import { Spinner } from "@/components/ui/spinner";
import { NavigationPending } from "@/components/ui/navigation-pending";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { Field, FieldLabel } from "@/components/ui/field";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import type { StaffRole } from "@/lib/auth/roles";
import { propertyContent } from "../shared/property-content";
import { type PatchProperty, type StaffProperty } from "../data/types";

export function PropertyLifecycleControls({
  property,
  role,
  pending,
  pendingLabel,
  mutationLocked,
  confirmOpen,
  onConfirmOpenChange,
  onSaveIntent,
  onPublishIntent,
  onTransition,
  onDelete,
  onReload,
}: {
  property: StaffProperty | undefined;
  role: StaffRole;
  pending: boolean;
  pendingLabel?: string;
  mutationLocked: boolean;
  confirmOpen: boolean;
  onConfirmOpenChange: (open: boolean) => void;
  onSaveIntent: () => void;
  onPublishIntent: () => void;
  onTransition: (patch: PatchProperty, text: string) => Promise<void>;
  onDelete: () => Promise<void>;
  onReload: () => Promise<void>;
}) {
  const locale = useLocale();
  const title =
    property && propertyContent(property.title, property.titleAr, locale);
  const archived = property?.publishingState === "archived";
  const t = useTranslations("public.propertyLifecycle");
  const progress = useTranslations("public.propertyForm");

  return (
    <Card className="xl:sticky xl:top-6">
      <CardContent className="space-y-5">
        <h2 className="font-semibold">{t("heading")}</h2>
        <div className="flex flex-wrap gap-2">
          <Badge variant="outline">
            {t(property?.publishingState ?? "draft")}
          </Badge>
          {property && (
            <Badge variant="outline">{t(property.availability)}</Badge>
          )}
        </div>
        {property?.publishingState === "published" && (
          <p className="text-sm leading-6 text-muted-foreground">
            {t("publishedHelp")}
          </p>
        )}
        {!archived && (
          <>
            <SubmitButton
              className="w-full"
              pending={pending && pendingLabel === progress("saving")}
              disabled={pending || mutationLocked}
              label={property ? t("save") : t("saveDraft")}
              pendingLabel={progress("saving")}
              onClick={onSaveIntent}
            />
            {property &&
              (property.publishingState === "draft" ? (
                <Button
                  className="w-full"
                  type="submit"
                  variant="outline"
                  disabled={pending || mutationLocked}
                  onClick={onPublishIntent}
                >
                  {pending && pendingLabel === progress("publishing") && (
                    <Spinner className="size-5 text-primary" />
                  )}
                  {pending && pendingLabel === progress("publishing")
                    ? pendingLabel
                    : t("publish")}
                </Button>
              ) : (
                <Button
                  className="w-full"
                  type="button"
                  variant="outline"
                  disabled={pending || mutationLocked}
                  onClick={() =>
                    void onTransition(
                      { publishingState: "draft" },
                      t("drafted"),
                    )
                  }
                >
                  {t("unpublish")}
                </Button>
              ))}
            {property && (
              <Field>
                <FieldLabel htmlFor="property-availability">
                  {t("availability")}
                </FieldLabel>
                <NativeSelect
                  id="property-availability"
                  className="w-full"
                  disabled={pending || mutationLocked}
                  value={property.availability}
                  onChange={(event) =>
                    void onTransition(
                      {
                        availability: event.target
                          .value as StaffProperty["availability"],
                      },
                      t("availabilitySaved"),
                    )
                  }
                >
                  <NativeSelectOption value="available">
                    {t("available")}
                  </NativeSelectOption>
                  <NativeSelectOption
                    value={property.purpose === "sale" ? "sold" : "rented"}
                  >
                    {property.purpose === "sale" ? t("sold") : t("rented")}
                  </NativeSelectOption>
                </NativeSelect>
              </Field>
            )}
          </>
        )}
        {property && (
          <div className="space-y-3 border-t border-border pt-5">
            {archived ? (
              <Button
                className="w-full"
                type="button"
                variant="outline"
                disabled={pending || mutationLocked}
                onClick={() =>
                  void onTransition({ publishingState: "draft" }, t("restored"))
                }
              >
                {t("restore")}
              </Button>
            ) : (
              <Button
                className="w-full"
                type="button"
                variant="outline"
                disabled={pending || mutationLocked}
                onClick={() =>
                  void onTransition(
                    { publishingState: "archived" },
                    t("archivedDone"),
                  )
                }
              >
                {t("archive")}
              </Button>
            )}
            {archived && role === "admin" && (
              <AlertDialog
                open={confirmOpen}
                onOpenChange={onConfirmOpenChange}
              >
                <AlertDialogTrigger
                  render={
                    <Button
                      className="w-full"
                      variant="destructive"
                      disabled={pending || mutationLocked}
                    />
                  }
                >
                  {t("delete")}
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>
                      {t.rich("deleteNamed", {
                        title: title?.text ?? "",
                        property: (chunks) => (
                          <bdi lang={title?.lang} dir={title?.dir}>
                            {chunks}
                          </bdi>
                        ),
                      })}
                    </AlertDialogTitle>
                    <AlertDialogDescription>
                      {t("deleteHelp")}
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel disabled={pending || mutationLocked}>
                      {t("cancel")}
                    </AlertDialogCancel>
                    <AlertDialogAction
                      variant="destructive"
                      disabled={pending || mutationLocked}
                      aria-busy={
                        pending && pendingLabel === progress("deleting")
                      }
                      onClick={() => void onDelete()}
                    >
                      {pending && pendingLabel === progress("deleting") && (
                        <Spinner className="size-5" />
                      )}
                      {pending && pendingLabel === progress("deleting")
                        ? pendingLabel
                        : t("deleteConfirm")}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                  <p role="status" className="text-sm text-muted-foreground">
                    {pending && pendingLabel === progress("deleting")
                      ? pendingLabel
                      : ""}
                  </p>
                </AlertDialogContent>
              </AlertDialog>
            )}
          </div>
        )}
        {property?.publishingState === "published" &&
          property.availability === "available" && (
            <Link
              href={`/properties/${property.id}`}
              className={buttonVariants({ variant: "outline" })}
            >
              {t("viewPublic")}
              <NavigationPending />
            </Link>
          )}
        <Link
          href="/crm/properties"
          className="inline-flex min-h-11 items-center text-sm text-muted-foreground underline"
        >
          {t("back")}
        </Link>
        {property && (
          <Button
            type="button"
            variant="outline"
            disabled={pending}
            onClick={onReload}
          >
            {t("reload")}
          </Button>
        )}
        <p
          role="status"
          aria-live="polite"
          className="flex items-center gap-2 text-sm text-muted-foreground"
        >
          {pending && pendingLabel && !confirmOpen && (
            <Spinner className="size-5 text-primary" />
          )}
          {pending && !confirmOpen ? pendingLabel : ""}
        </p>
      </CardContent>
    </Card>
  );
}
