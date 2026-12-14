"use client";
import { useId, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { useForm, useWatch } from "react-hook-form";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  TextField,
  TextareaField,
  SelectField,
} from "@/components/forms/fields";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { SubmitButton } from "@/components/ui/submit-button";
import { useLocaleNavigationGuard } from "@/i18n/locale-navigation-guard";
import { dubaiDate } from "@/features/viewings/data/calendar";
import { fileProblem, types, personal, transaction, type Kind } from "./model";
import type { Operation } from "./transfer";

export type Intent = {
  title:
    | "request"
    | "verify"
    | "reject"
    | "cancel"
    | "remind"
    | "revoke"
    | "share"
    | "withdraw"
    | "replace"
    | "addPrivate"
    | "addRecord"
    | "submit"
    | "onBehalf"
    | "reuse";
  context: string;
  notice?: string;
  path?: string;
  fields?: object;
};
type Values = {
  type: Kind;
  items: Kind[];
  label: string;
  dueDate: string;
  message: string;
  reason: string;
  attach: boolean;
};
export function DocumentDialog({
  intent,
  pending,
  dealId,
  close,
  save,
}: {
  intent: Intent;
  pending: boolean;
  dealId?: string;
  close: () => void;
  save: (
    operation: Operation,
    progress: (value: number) => void,
  ) => Promise<string>;
}) {
  const t = useTranslations("portal.documents");
  const uid = useId();
  const lock = useRef(false);
  const [files, setFiles] = useState<File[]>([]);
  const [failure, setFailure] = useState("");
  const [progress, setProgress] = useState(0);
  const {
    register,
    handleSubmit,
    control,
    formState: { isSubmitting, isDirty, errors },
  } = useForm<Values>({ defaultValues: { items: [] } });
  const [type, items] = useWatch({ control, name: ["type", "items"] });
  const { title, context, notice, path, fields } = intent;
  const request = title === "request";
  const record = title === "addRecord";
  const library = title === "addPrivate";
  const needsLabel =
    (request && items.includes("other")) || (record && type === "other");
  const problem = files.length && fileProblem(files);
  useLocaleNavigationGuard({
    pending: isSubmitting,
    dirty: isDirty || files.length > 0,
  });
  function append(list: FileList) {
    if (!list.length || lock.current) return;
    const incoming = Array.from(list);
    setFiles((previous) => [...previous, ...incoming]);
    setFailure("");
  }
  async function submit(values: Values) {
    if (lock.current || pending) return;
    if (path) {
      const error = fileProblem(files);
      if (error) {
        setFailure(t(error));
        return;
      }
    }
    lock.current = true;
    setFailure("");
    setProgress(0);
    const input = {
      ...fields,
      ...(path ? {} : { action: title }),
      ...(request
        ? {
            items: values.items.map((type) =>
              type === "other"
                ? { type, label: values.label.trim() }
                : { type },
            ),
            dueDate: values.dueDate || undefined,
            message: values.message?.trim() || undefined,
          }
        : {}),
      ...(record || library ? { type: values.type } : {}),
      ...(record && needsLabel ? { label: values.label.trim() } : {}),
      ...(record && values.attach ? { dealId } : {}),
      ...(title === "reject" ? { reason: values.reason.trim() } : {}),
    };
    try {
      setFailure(
        await save(
          { input, upload: path ? { path, files } : undefined },
          setProgress,
        ),
      );
    } finally {
      lock.current = false;
    }
  }
  const required = (value: string) => !!value.trim() || t("required");
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !lock.current) close();
      }}
    >
      <DialogContent
        className="max-h-[90dvh] overflow-y-auto sm:max-w-lg"
        showCloseButton={!isSubmitting}
      >
        <DialogTitle className="pe-9 leading-normal">{t(title)}</DialogTitle>
        <DialogDescription className="wrap-anywhere">
          <bdi>{context}</bdi>
          {notice && <span className="mt-2 block">{notice}</span>}
        </DialogDescription>
        <form
          onSubmit={(event) => handleSubmit(submit)(event)}
          className="min-w-0 space-y-4"
          noValidate
        >
          <fieldset disabled={isSubmitting} className="min-w-0 space-y-4">
            {request && (
              <>
                <fieldset aria-describedby={uid + "-items"}>
                  <legend className="mb-2 font-medium">
                    {t("chooseTypes")}
                  </legend>
                  <div className="grid gap-x-3 sm:grid-cols-2">
                    {types.map((kind) => (
                      <label
                        key={kind}
                        className="flex min-h-11 items-center gap-2"
                      >
                        <input
                          type="checkbox"
                          className="size-5 accent-primary"
                          value={kind}
                          {...register("items", {
                            validate: (items) =>
                              !!items?.length || t("chooseTypes"),
                          })}
                        />
                        {t(kind)}
                      </label>
                    ))}
                  </div>
                  <FieldError id={uid + "-items"}>
                    {errors.items?.message}
                  </FieldError>
                </fieldset>
                <TextField
                  type="date"
                  id={uid + "-due"}
                  label={t("dueDate")}
                  min={dubaiDate()}
                  {...register("dueDate", {
                    validate: (date) =>
                      !date || date >= dubaiDate() || t("past"),
                  })}
                  error={errors.dueDate?.message}
                />
                <TextareaField
                  id={uid + "-message"}
                  label={t("message")}
                  maxLength={500}
                  {...register("message")}
                />
              </>
            )}
            {(record || library) && (
              <SelectField
                id={uid + "-type"}
                label={t("type")}
                {...register("type")}
              >
                {(record ? transaction : personal).map((kind) => (
                  <option key={kind} value={kind}>
                    {t(kind)}
                  </option>
                ))}
              </SelectField>
            )}
            {needsLabel && (
              <TextField
                id={uid + "-label"}
                label={t("label")}
                maxLength={80}
                required
                {...register("label", { validate: required })}
                error={errors.label?.message}
              />
            )}
            {record && dealId && (
              <label className="flex min-h-11 items-center gap-2">
                <input
                  type="checkbox"
                  className="size-5 accent-primary"
                  {...register("attach")}
                />
                {t("attach")}
              </label>
            )}
            {title === "reject" && (
              <TextareaField
                id={uid + "-reason"}
                label={t("reason")}
                maxLength={500}
                required
                {...register("reason", { validate: required })}
                error={errors.reason?.message}
              />
            )}
            {path && (
              <div
                className="space-y-2"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  append(e.dataTransfer.files);
                }}
              >
                <label className="block cursor-pointer rounded-lg border border-dashed border-primary p-3">
                  <span className="font-medium">{t("drop")}</span>
                  <span
                    className="my-1 block text-muted-foreground"
                    id={uid + "-help"}
                  >
                    {t("limits")}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,application/pdf"
                    multiple
                    className="min-h-11 w-full min-w-0 py-2 file:me-2 file:font-medium file:text-primary"
                    aria-invalid={!!problem}
                    aria-describedby={
                      uid + "-help" + (problem ? " " + uid + "-files" : "")
                    }
                    onChange={(e) => {
                      if (e.target.files) append(e.target.files);
                      e.target.value = "";
                    }}
                  />
                </label>
                <ol aria-live="polite">
                  {files.map((f, i) => (
                    <li
                      key={i}
                      className="flex items-center justify-between gap-2"
                    >
                      <bdi className="min-w-0 wrap-anywhere">{f.name}</bdi>
                      <Button
                        size="sm"
                        variant="ghost"
                        type="button"
                        aria-label={t("remove") + " " + f.name}
                        disabled={isSubmitting}
                        onClick={() => {
                          setFiles(files.filter((_, n) => n !== i));
                          setFailure("");
                        }}
                      >
                        {t("remove")}
                      </Button>
                    </li>
                  ))}
                </ol>
                <FieldError id={uid + "-files"}>
                  {problem ? t(problem) : null}
                </FieldError>
              </div>
            )}
          </fieldset>
          {failure && (
            <Alert variant="destructive">
              <AlertDescription>{failure}</AlertDescription>
            </Alert>
          )}
          {isSubmitting && path && (
            <div role="status">
              <progress
                max={100}
                value={progress}
                className="w-full accent-primary"
              />
              {progress === 100 ? t("checking") : t("uploading", { progress })}
            </div>
          )}
          <div className="flex flex-wrap justify-end gap-2">
            <Button
              variant="outline"
              type="button"
              onClick={close}
              disabled={isSubmitting}
            >
              {t("back")}
            </Button>
            <SubmitButton
              pending={isSubmitting}
              disabled={
                pending || Boolean(problem) || (!!path && !files.length)
              }
              label={t(title)}
              pendingLabel={t("saving")}
            />
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
