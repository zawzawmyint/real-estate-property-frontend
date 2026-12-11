"use client";
import { useCrmCopy, createCrmCopy } from "@/i18n/crm-copy";

import { useEffect, useId, useState } from "react";
import { propertyContent } from "@/features/properties/shared/property-content";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { FieldLabel } from "@/components/ui/field";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { getCandidates, getPropertyCandidates } from "../data/queries";

type Option = {
  id: string;
  name: string;
  nameAr?: string | null;
  lang?: "en" | "ar";
  dir?: "ltr" | "rtl";
  purpose?: "sale" | "rent";
};
export function SearchPicker({
  kind,
  value,
  onChange,
  disabled = false,
  currentLabel,
  emptyLabel,
  loadOptions,
}: {
  kind: "agent" | "property";
  value: string;
  onChange: (value: string, option?: Option) => void;
  disabled?: boolean;
  currentLabel?: string;
  emptyLabel?: string;
  loadOptions?: (
    query: string,
    page: number,
    signal: AbortSignal,
  ) => Promise<{ items: Option[]; total: number; pageSize: number }>;
}) {
  const copy = useCrmCopy();
  const id = useId();
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<{
    items: Option[];
    total: number;
    pageSize: number;
  }>();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [retry, setRetry] = useState(0);
  const locale = copy.locale;
  useEffect(() => {
    const copy = createCrmCopy(locale);
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setLoading(true);
      setError("");
      const request = loadOptions
        ? loadOptions(query, page, controller.signal)
        : kind === "agent"
          ? getCandidates(query, page, controller.signal).then((data) => ({
              ...data,
              items: data.items.map((item) => ({
                id: item.id,
                name: item.name,
              })),
            }))
          : getPropertyCandidates(query, page, controller.signal);
      request
        .then((options) => {
          if (!controller.signal.aborted) setResult(options);
        })
        .catch(() => {
          if (!controller.signal.aborted)
            setError(copy("Options could not be loaded."));
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [kind, loadOptions, page, query, retry, locale]);
  return (
    <div className="min-w-0 space-y-3">
      <FieldLabel htmlFor={`${id}-search`}>
        {kind === "agent"
          ? copy("Search active agents")
          : copy("Search properties")}
      </FieldLabel>
      <Input
        id={`${id}-search`}
        value={query}
        maxLength={120}
        disabled={disabled}
        placeholder={
          kind === "agent"
            ? copy("Search by agent name")
            : copy("Search by property title")
        }
        onChange={(event) => {
          setQuery(event.target.value);
          setPage(1);
        }}
      />
      <fieldset
        disabled={disabled || loading}
        className="max-h-52 overflow-y-auto rounded-lg border border-border p-2"
      >
        <legend className="sr-only">
          {kind === "agent" ? copy("Select agent") : copy("Select property")}
        </legend>
        <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-md px-2 hover:bg-muted">
          <input
            type="radio"
            name={id}
            checked={!value}
            onChange={() => onChange("")}
          />
          <span>
            {emptyLabel ??
              (kind === "agent"
                ? copy("Unassigned")
                : copy("No property selected"))}
          </span>
        </label>
        {value && !result?.items.some((item) => item.id === value) && (
          <label className="flex min-h-11 items-center gap-3 rounded-md bg-muted px-2">
            <input type="radio" name={id} checked readOnly />
            <span className="break-words">
              {currentLabel || copy("Current selection")}
            </span>
          </label>
        )}
        {!loading &&
          result?.items.map((item) => (
            <label
              key={item.id}
              className="flex min-h-11 cursor-pointer items-center gap-3 rounded-md px-2 hover:bg-muted"
            >
              <input
                type="radio"
                name={id}
                checked={value === item.id}
                onChange={() => onChange(item.id, item)}
              />
              <bdi
                className="min-w-0 break-words"
                lang={
                  item.lang ??
                  (kind === "property"
                    ? propertyContent(item.name, item.nameAr, copy.locale).lang
                    : undefined)
                }
                dir={
                  item.dir ??
                  (kind === "property"
                    ? propertyContent(item.name, item.nameAr, copy.locale).dir
                    : "auto")
                }
              >
                {kind === "property"
                  ? propertyContent(item.name, item.nameAr, copy.locale).text
                  : item.name}
              </bdi>
            </label>
          ))}
        {loading && (
          <p role="status" className="p-3 text-sm text-muted-foreground">
            {copy("Loading options…")}
          </p>
        )}
        {!loading && !error && result?.items.length === 0 && (
          <p className="p-3 text-sm text-muted-foreground">
            {kind === "agent"
              ? copy("No active agents found.")
              : loadOptions
                ? copy("No properties match this search.")
                : copy("No eligible properties on this result page.")}
          </p>
        )}
      </fieldset>
      {error && (
        <Alert variant="destructive">
          <AlertDescription>
            {error}{" "}
            <Button
              type="button"
              variant="outline"
              onClick={() => setRetry((value) => value + 1)}
            >
              {copy("Retry options")}
            </Button>
          </AlertDescription>
        </Alert>
      )}
      {result && result.total > result.pageSize && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <Button
            type="button"
            variant="outline"
            disabled={disabled || loading || page === 1}
            onClick={() => setPage(page - 1)}
          >
            {copy("Previous options")}
          </Button>
          <span>
            {copy("Page {page} of {total}", {
              page,
              total: Math.ceil(result.total / result.pageSize),
            })}
          </span>
          <Button
            type="button"
            variant="outline"
            disabled={
              disabled || loading || page * result.pageSize >= result.total
            }
            onClick={() => setPage(page + 1)}
          >
            {copy("Next options")}
          </Button>
        </div>
      )}
    </div>
  );
}
