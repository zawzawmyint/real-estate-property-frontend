"use client";

import { useTranslations } from "next-intl";
import { buttonVariants } from "@/components/ui/button-variants";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "@/i18n/navigation";
import { Link } from "@/i18n/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { SubmitButton } from "@/components/ui/submit-button";
import { Spinner } from "@/components/ui/spinner";
import { NavigationPending } from "@/components/ui/navigation-pending";
import { TextField, SelectField } from "@/components/forms/fields";
import { PublicSearchPanel } from "@/components/layout/public-search-panel";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  parseAedFilterToFils,
  filsToAed,
  propertyTypes,
  propertyPurposes,
} from "../data/input";
import { parsePublicFilters, serializePropertyFilters } from "../data/filters";
import { cn } from "@/lib/utils";
import { useClientReady } from "@/lib/use-client-ready";

function filterSchema(t: (key: string) => string) {
  const optionalMoney = z.string().refine((value) => {
    if (!value) return true;

    try {
      parseAedFilterToFils(value);

      return true;
    } catch {
      return false;
    }
  }, t("validMoney"));

  return z
    .object({
      purpose: z.enum(propertyPurposes),
      location: z.string().trim().max(120, t("locationLength")),
      type: z.enum(["", ...propertyTypes]),
      minPrice: optionalMoney,
      maxPrice: optionalMoney,
      minBedrooms: z
        .string()
        .refine(
          (value) => value === "" || /^(?:[0-9]|1[0-9]|20)$/.test(value),
          t("validBedrooms"),
        ),
    })
    .superRefine((values, context) => {
      if (!values.minPrice || !values.maxPrice) return;

      try {
        if (
          parseAedFilterToFils(values.minPrice) >
          parseAedFilterToFils(values.maxPrice)
        )
          context.addIssue({
            code: "custom",
            path: ["maxPrice"],
            message: t("maxRange"),
          });
      } catch {
        /* Individual money fields already describe invalid input. */
      }
    });
}

type FilterValues = z.infer<ReturnType<typeof filterSchema>>;

function SearchForm({
  query = "",
  id,
  home = false,
  onApplied,
}: {
  query?: string;
  id: string;
  home?: boolean;
  onApplied?: () => void;
}) {
  const router = useRouter();
  const t = useTranslations("public.propertyFilters");
  const p = useTranslations("public.property");
  const ready = useClientReady();
  const [pending, startTransition] = useTransition();
  const applied = parsePublicFilters(new URLSearchParams(query));
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FilterValues>({
    resolver: zodResolver(filterSchema(t)),
    defaultValues: {
      purpose: applied.purpose ?? "sale",
      location: applied.location ?? "",
      type: applied.type ?? "",
      minPrice:
        applied.minPriceFils === undefined
          ? ""
          : filsToAed(applied.minPriceFils),
      maxPrice:
        applied.maxPriceFils === undefined
          ? ""
          : filsToAed(applied.maxPriceFils),
      minBedrooms: applied.minBedrooms?.toString() ?? "",
    },
  });

  function applyFilters(values: FilterValues) {
    const next = serializePropertyFilters({
      ...applied,
      purpose: values.purpose,
      location: values.location || undefined,
      type: values.type || undefined,
      minPriceFils: values.minPrice
        ? parseAedFilterToFils(values.minPrice)
        : undefined,
      maxPriceFils: values.maxPrice
        ? parseAedFilterToFils(values.maxPrice)
        : undefined,
      minBedrooms:
        values.minBedrooms === "" ? undefined : Number(values.minBedrooms),
      page: 1,
    });

    if (next.toString() === query) onApplied?.();
    startTransition(() => router.push(`/properties?${next}`));
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    return handleSubmit(applyFilters)(event);
  }

  return (
    <form
      onSubmit={submit}
      noValidate
      aria-busy={pending}
      aria-label={home ? t("find") : t("filter")}
      className={home ? "home-search-form" : "listing-search-form"}
    >
      <fieldset
        disabled={!ready || pending}
        className={home ? "home-search-fields" : "listing-search-fields"}
      >
        <fieldset
          className={cn(
            "flex gap-2 border-b border-border",
            !home && "listing-search-purpose",
          )}
        >
          <legend className="sr-only">{t("purpose")}</legend>
          {(
            [
              ["sale", t("buy")],
              ["rent", t("rent")],
            ] as const
          ).map(([value, label]) => (
            <label key={value} className="relative cursor-pointer">
              <input
                type="radio"
                value={value}
                {...register("purpose")}
                className="peer sr-only"
              />
              <span className="inline-flex min-h-12 min-w-20 items-center justify-center border-b-2 border-transparent px-5 text-sm font-medium text-muted-foreground peer-checked:border-primary peer-checked:text-primary peer-focus-visible:rounded peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring">
                {label}
              </span>
            </label>
          ))}
        </fieldset>
        <div
          className={cn(
            "grid items-start gap-4",
            home
              ? "sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1.5fr_auto]"
              : "listing-search-controls",
          )}
        >
          <TextField
            id={`${id}-location`}
            label={t("location")}
            placeholder={t("city")}
            autoComplete="off"
            {...register("location")}
            error={errors.location?.message}
            fieldClassName={home ? undefined : "listing-search-location"}
          />
          <SelectField
            id={`${id}-type`}
            label={t("type")}
            fieldClassName={home ? undefined : "listing-search-type"}
            {...register("type")}
            error={errors.type?.message}
            className="w-full [&_select]:min-h-12 [&_select]:bg-card"
          >
            <NativeSelectOption value="">{t("anyType")}</NativeSelectOption>
            {propertyTypes.map((type) => (
              <NativeSelectOption key={type} value={type}>
                {p(type)}
              </NativeSelectOption>
            ))}
          </SelectField>
          <div
            role="group"
            aria-labelledby={`${id}-budget-heading`}
            className={cn(
              "grid gap-3",
              home
                ? "home-budget-group min-[400px]:grid-cols-2"
                : "listing-budget-group",
            )}
          >
            <p
              id={`${id}-budget-heading`}
              className={home ? "home-budget-heading" : "sr-only"}
            >
              {t("budget")}
            </p>
            <TextField
              id={`${id}-min-price`}
              label={t("minAed")}
              fieldClassName={home ? "[&>label]:sr-only" : undefined}
              inputMode="decimal"
              placeholder={home ? t("min") : t("noMin")}
              {...register("minPrice")}
              error={errors.minPrice?.message}
              aria-describedby={`${id}-budget-note`}
            />
            <TextField
              id={`${id}-max-price`}
              label={t("maxAed")}
              fieldClassName={home ? "[&>label]:sr-only" : undefined}
              inputMode="decimal"
              placeholder={home ? t("max") : t("noMax")}
              {...register("maxPrice")}
              error={errors.maxPrice?.message}
              aria-describedby={`${id}-budget-note`}
            />
          </div>
          {!home && (
            <SelectField
              id={`${id}-bedrooms`}
              label={t("minBeds")}
              fieldClassName="listing-search-bedrooms"
              {...register("minBedrooms")}
              error={errors.minBedrooms?.message}
              className="w-full [&_select]:min-h-12 [&_select]:bg-card"
            >
              <NativeSelectOption value="">{t("anyBeds")}</NativeSelectOption>
              <NativeSelectOption value="0">{t("studio")}</NativeSelectOption>
              {Array.from({ length: 20 }, (_, i) => (
                <NativeSelectOption key={i + 1} value={String(i + 1)}>
                  {t("beds", { count: i + 1 })}
                </NativeSelectOption>
              ))}
            </SelectField>
          )}
          <SubmitButton
            pending={pending}
            pendingLabel={t("searching")}
            label={home ? t("search") : t("apply")}
            className={
              home
                ? "min-h-12 self-start sm:mt-[26px]"
                : "listing-search-submit"
            }
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
          <p id={`${id}-budget-note`}>
            {t("budgetHelp")}
            {!home && <span className="mt-1 block">{t("chooseHelp")}</span>}
          </p>
          {!home && (
            <Link
              href="/properties?purpose=sale"
              onClick={query === "purpose=sale" ? onApplied : undefined}
              className={buttonVariants({ variant: "outline" })}
            >
              {t("clear")}
              <NavigationPending />
            </Link>
          )}
        </div>
      </fieldset>
    </form>
  );
}

export function PropertyFilters({
  query = "",
  home = false,
}: {
  query?: string;
  home?: boolean;
}) {
  const t = useTranslations("public.propertyFilters");
  const [open, setOpen] = useState(false);
  const previousQuery = useRef(query);
  const closeFilters = useCallback(() => setOpen(false), []);

  useEffect(() => {
    if (previousQuery.current !== query) closeFilters();
    previousQuery.current = query;
  }, [query, closeFilters]);
  const ready = useClientReady();

  if (home) return <SearchForm id="home-search" home />;

  return (
    <>
      <PublicSearchPanel
        treatment="listing"
        className="listing-search-dock hidden lg:block"
      >
        <SearchForm key={query} query={query} id="desktop-filters" />
      </PublicSearchPanel>
      <div className="lg:hidden">
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger
            render={
              <Button
                variant="outline"
                className="w-full bg-card"
                disabled={!ready}
              />
            }
          >
            {t("filters")}
          </SheetTrigger>
          <SheetContent className="w-full! max-w-md! overflow-y-auto px-5 pb-6">
            <SheetHeader className="px-0 pt-7 pe-10">
              <SheetTitle>{t("filter")}</SheetTitle>
              <SheetDescription>{t("filterHelp")}</SheetDescription>
            </SheetHeader>
            <SearchForm
              key={query}
              query={query}
              id="mobile-filters"
              onApplied={closeFilters}
            />
          </SheetContent>
        </Sheet>
      </div>
    </>
  );
}

export function PropertySort({ query }: { query: string }) {
  const t = useTranslations("public.propertyFilters");
  const router = useRouter();
  const ready = useClientReady();
  const [pending, startTransition] = useTransition();
  const applied = parsePublicFilters(new URLSearchParams(query));

  return (
    <div className="flex flex-wrap items-center gap-3" aria-busy={pending}>
      <label htmlFor="property-sort" className="text-sm text-muted-foreground">
        {t("sort")}
      </label>
      <NativeSelect
        id="property-sort"
        value={applied.sort ?? "newest"}
        disabled={!ready || pending}
        className="w-44 bg-card"
        onChange={(event) => {
          const next = serializePropertyFilters({
            ...applied,
            sort: event.target.value as "newest" | "price_asc" | "price_desc",
            page: 1,
          });

          startTransition(() => router.push(`/properties?${next}`));
        }}
      >
        <NativeSelectOption value="newest">{t("newest")}</NativeSelectOption>
        <NativeSelectOption value="price_asc">
          {t("lowHigh")}
        </NativeSelectOption>
        <NativeSelectOption value="price_desc">
          {t("highLow")}
        </NativeSelectOption>
      </NativeSelect>
      <span
        role="status"
        className="inline-flex items-center gap-2 text-sm text-primary"
      >
        {pending && (
          <>
            <Spinner className="size-5" />
            {t("sorting")}
          </>
        )}
      </span>
    </div>
  );
}
