"use client";
import { useCrmCopy } from "@/i18n/crm-copy";

import { CollectionToolbar } from "@/components/crm/collection-toolbar";
import { cancelCsvExports } from "@/components/crm/csv-export";
import { FilterChip } from "@/components/crm/filter-chip";
import { Icon } from "@/components/ui/icon";
import { TextField, SelectField } from "@/components/forms/fields";
import { useEffect, useState, useTransition } from "react";
import { Link } from "@/i18n/navigation";
import { useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetTrigger,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
} from "@/components/ui/sheet";
import { useClientReady } from "@/lib/use-client-ready";
import {
  stages,
  stageLabels,
  sourceLabels,
  temperatureLabels,
} from "../data/input";
import { leadsHref, type LeadFilters } from "../data/filters";
import { pipelineHref } from "../data/pipeline";
import { SearchPicker } from "./search-picker";

export function LeadFilters({
  filters,
  manager,
  checkingSession = false,
  pipeline = false,
}: {
  filters: LeadFilters;
  manager: boolean;
  checkingSession?: boolean;
  pipeline?: boolean;
}) {
  const copy = useCrmCopy();
  const href = pipeline ? pipelineHref : leadsHref;
  const ready = useClientReady();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [search, setSearch] = useState({
    source: filters.q || "",
    value: filters.q || "",
    requested: filters.q || "",
  });
  // Keep the same input mounted across streaming navigation. Synchronize browser
  // back/forward without discarding typing that continued during our own search.
  if (search.source !== (filters.q || ""))
    setSearch({
      ...search,
      source: filters.q || "",
      value:
        (filters.q || "") === search.requested ? search.value : filters.q || "",
    });
  const q = search.value;
  const [open, setOpen] = useState(false);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [draft, setDraft] = useState(filters);
  function navigate(next: LeadFilters) {
    if (checkingSession) return;
    if (!pipeline && href({ ...next, page: 1 }) !== href(filters))
      cancelCsvExports();
    startTransition(() => router.push(href({ ...next, page: 1 })));
  }
  useEffect(() => {
    if (checkingSession) return;
    if (q.trim() === (filters.q || "").trim()) return;
    const timer = setTimeout(() => {
      setSearch((current) => ({ ...current, requested: q.trim() }));
      if (!pipeline) cancelCsvExports();
      startTransition(() =>
        router.push(href({ ...filters, q: q.trim(), page: 1 })),
      );
    }, 300);
    return () => clearTimeout(timer);
  }, [q, filters, router, checkingSession, href, pipeline]);
  const count = [
    filters.stage,
    filters.source,
    filters.agentId,
    filters.duplicates,
    filters.temperature,
  ].filter(Boolean).length;
  function controls(
    value: LeadFilters,
    change: (next: LeadFilters) => void,
    suffix: string,
    includeSort = true,
  ) {
    return (
      <>
        <SelectField
          label={copy("Temperature")}
          id={`lead-temperature-${suffix}`}
          value={value.temperature || ""}
          onChange={(event) =>
            change({
              ...value,
              temperature: (event.target.value ||
                undefined) as LeadFilters["temperature"],
            })
          }
        >
          <option value="">{copy("All temperatures")}</option>
          {Object.entries(temperatureLabels).map(([key, label]) => (
            <option key={key} value={key}>
              {typeof label === "string" ? copy(label) : label}
            </option>
          ))}
        </SelectField>
        <SelectField
          label={copy("Possible duplicates")}
          id={`lead-duplicates-${suffix}`}
          value={value.duplicates || ""}
          onChange={(event) =>
            change({
              ...value,
              duplicates: event.target.value === "only" ? "only" : undefined,
            })
          }
        >
          <option value="">{copy("All leads")}</option>
          <option value="only">{copy("Matching phone numbers only")}</option>
        </SelectField>
        {!pipeline && (
          <SelectField
            label={copy("Stage")}
            id={`lead-stage-${suffix}`}
            value={value.stage || ""}
            onChange={(event) =>
              change({ ...value, stage: event.target.value })
            }
          >
            <option value="">{copy("All stages")}</option>
            {stages.map((stage) => (
              <option key={stage} value={stage}>
                {copy(stageLabels[stage])}
              </option>
            ))}
          </SelectField>
        )}
        <SelectField
          label={copy("Source")}
          id={`lead-source-${suffix}`}
          value={value.source || ""}
          onChange={(event) => change({ ...value, source: event.target.value })}
        >
          <option value="">{copy("All sources")}</option>
          {Object.entries(sourceLabels).map(([key, label]) => (
            <option key={key} value={key}>
              {typeof label === "string" ? copy(label) : label}
            </option>
          ))}
        </SelectField>
        {includeSort && (
          <SelectField
            label={copy("Sort by")}
            id={`lead-sort-${suffix}`}
            value={value.sort}
            onChange={(event) =>
              change({
                ...value,
                sort: event.target.value as LeadFilters["sort"],
              })
            }
          >
            <option value="newest">{copy("Newest first")}</option>
            <option value="oldest">{copy("Oldest first")}</option>
            <option value="updated">{copy("Recently updated")}</option>
          </SelectField>
        )}
      </>
    );
  }
  const disabled = !ready || checkingSession;
  function removeFilter(
    key: "q" | "stage" | "source" | "agentId" | "duplicates" | "temperature",
  ) {
    if (key === "q") {
      setSearch({ source: filters.q || "", value: "", requested: "" });
    } else navigate({ ...filters, [key]: undefined });
    document.getElementById("lead-search")?.focus();
  }
  return (
    <div aria-busy={pending}>
      <CollectionToolbar
        filters={
          advancedOpen ? (
            <fieldset
              id="lead-advanced-filters"
              disabled={disabled}
              className="hidden min-w-0 gap-4 rounded-lg border border-border bg-card p-4 md:grid md:grid-cols-2"
            >
              {controls(filters, navigate, "desktop", false)}
              {manager && filters.view === "all" && (
                <div className="space-y-3 md:col-span-2">
                  <p className="text-sm font-medium">
                    {copy("Assigned agent")}
                  </p>
                  <SearchPicker
                    kind="agent"
                    value={filters.agentId || ""}
                    currentLabel={copy("Selected agent")}
                    disabled={disabled}
                    onChange={(agentId) => navigate({ ...filters, agentId })}
                  />
                </div>
              )}
            </fieldset>
          ) : undefined
        }
        navigation={
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <nav
              aria-label={copy("Lead display")}
              className="flex gap-5 sm:border-e sm:border-border sm:pe-6"
            >
              {[
                [false, copy("List")],
                [true, copy("Pipeline")],
              ].map(([isPipeline, label]) => (
                <Link
                  key={String(label)}
                  aria-current={pipeline === isPipeline ? "page" : undefined}
                  href={
                    isPipeline
                      ? pipelineHref({
                          ...filters,
                          view: manager ? "all" : "mine",
                        })
                      : leadsHref(filters)
                  }
                  className={`inline-flex min-h-11 items-center border-b-2 text-sm font-medium ${pipeline === isPipeline ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`}
                >
                  {typeof label === "string" ? copy(label) : label}
                </Link>
              ))}
            </nav>
            <nav
              aria-label={copy("Lead views")}
              className="flex flex-wrap gap-5"
            >
              {(checkingSession
                ? []
                : manager
                  ? [
                      ["all", copy("All leads")],
                      ["unassigned", copy("Unassigned")],
                    ]
                  : [["mine", copy("My leads")]]
              ).map(([view, label]) => (
                <Link
                  key={view}
                  href={href({
                    ...filters,
                    view: view as LeadFilters["view"],
                    agentId: undefined,
                    page: 1,
                  })}
                  aria-current={filters.view === view ? "page" : undefined}
                  className={`inline-flex min-h-11 items-center border-b-2 text-sm font-medium ${filters.view === view ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`}
                >
                  {typeof label === "string" ? copy(label) : label}
                </Link>
              ))}
            </nav>
            {!pipeline && (
              <Button
                type="button"
                variant="outline"
                className="sm:ms-auto"
                disabled={disabled || pending}
                onClick={() => startTransition(() => router.refresh())}
              >
                <Icon name="retry" />
                {copy("Refresh leads")}
              </Button>
            )}
          </div>
        }
        chips={
          !checkingSession &&
          (count > 0 || filters.q || filters.sort !== "newest") ? (
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              {filters.q && (
                <FilterChip
                  disabled={disabled}
                  removeLabel={copy("Remove search filter")}
                  onRemove={() => removeFilter("q")}
                >
                  {copy("Search:")}
                  {filters.q}
                </FilterChip>
              )}
              {filters.temperature && (
                <FilterChip
                  disabled={disabled}
                  removeLabel={copy("Remove temperature filter")}
                  onRemove={() => removeFilter("temperature")}
                >
                  {copy("Temperature:")}
                  {copy(temperatureLabels[filters.temperature])}
                </FilterChip>
              )}
              {filters.stage && (
                <FilterChip
                  disabled={disabled}
                  removeLabel={copy("Remove stage filter")}
                  onRemove={() => removeFilter("stage")}
                >
                  {copy("Stage:")}{" "}
                  {copy(stageLabels[filters.stage as keyof typeof stageLabels])}
                </FilterChip>
              )}
              {filters.source && (
                <FilterChip
                  disabled={disabled}
                  removeLabel={copy("Remove source filter")}
                  onRemove={() => removeFilter("source")}
                >
                  {copy("Source:")}{" "}
                  {copy(
                    sourceLabels[filters.source as keyof typeof sourceLabels],
                  )}
                </FilterChip>
              )}
              {filters.agentId && (
                <FilterChip
                  disabled={disabled}
                  removeLabel={copy("Remove assigned agent filter")}
                  onRemove={() => removeFilter("agentId")}
                >
                  {copy("Assigned agent")}
                </FilterChip>
              )}
              {filters.duplicates && (
                <FilterChip
                  disabled={disabled}
                  removeLabel={copy("Remove possible duplicates filter")}
                  onRemove={() => removeFilter("duplicates")}
                >
                  {copy("Possible duplicates")}
                </FilterChip>
              )}
              <Link
                className="inline-flex min-h-11 items-center px-2 text-sm font-medium text-primary underline-offset-4 hover:underline"
                href={href({ view: filters.view, sort: "newest", page: 1 })}
              >
                {copy("Clear filters")}
              </Link>
            </div>
          ) : undefined
        }
      >
        <fieldset
          disabled={disabled}
          className="grid min-w-0 gap-3 md:grid-cols-[minmax(12rem,1.5fr)_auto_minmax(10rem,1fr)]"
        >
          <div className="relative min-w-0">
            <Icon
              name="search"
              className="pointer-events-none absolute start-3 top-1/2 z-10 -translate-y-1/2 text-muted-foreground"
            />
            <TextField
              label={copy("Search leads")}
              fieldClassName="min-w-0 gap-0 [&>label]:sr-only"
              id="lead-search"
              type="search"
              maxLength={120}
              placeholder={copy("Search leads")}
              value={q}
              className="bg-card ps-10"
              onChange={(event) =>
                setSearch((current) => ({
                  ...current,
                  value: event.target.value,
                }))
              }
            />
          </div>
          <div className="hidden md:block">
            <Button
              type="button"
              variant="outline"
              className="w-full border-primary text-primary"
              disabled={disabled}
              aria-expanded={advancedOpen}
              aria-controls={advancedOpen ? "lead-advanced-filters" : undefined}
              onClick={() => setAdvancedOpen(!advancedOpen)}
            >
              <Icon name="filter" />
              {copy("Filters")}
              {count ? ` · ${count}` : ""}
            </Button>
          </div>
          <div className="md:hidden">
            <Sheet
              open={open}
              onOpenChange={(next) => {
                setOpen(next);
                if (next) setDraft(filters);
              }}
            >
              <SheetTrigger
                render={<Button variant="outline" disabled={disabled} />}
              >
                <Icon name="filter" />
                {copy("Filters")}
                {count ? ` (${count})` : ""}
              </SheetTrigger>
              <SheetContent className="w-[min(100%,24rem)] overflow-y-auto">
                <SheetHeader>
                  <SheetTitle>{copy("Filter leads")}</SheetTitle>
                  <SheetDescription>
                    {copy("Choose filters, then apply them together.")}
                  </SheetDescription>
                </SheetHeader>
                <div className="space-y-5 px-4">
                  {controls(draft, setDraft, "mobile")}
                  {manager && filters.view === "all" && (
                    <SearchPicker
                      kind="agent"
                      value={draft.agentId || ""}
                      currentLabel={copy("Selected agent")}
                      onChange={(agentId) => setDraft({ ...draft, agentId })}
                    />
                  )}
                </div>
                <SheetFooter>
                  <Button
                    disabled={disabled}
                    onClick={() => {
                      navigate(draft);
                      setOpen(false);
                    }}
                  >
                    {copy("Apply filters")}
                  </Button>
                  <Button variant="outline" onClick={() => setOpen(false)}>
                    {copy("Cancel")}
                  </Button>
                </SheetFooter>
              </SheetContent>
            </Sheet>
          </div>
          <div className="hidden md:block">
            <SelectField
              label={copy("Sort by")}
              fieldClassName="min-w-0 gap-0 [&>label]:sr-only"
              id="lead-sort-workspace"
              value={filters.sort}
              className="w-full bg-card"
              onChange={(event) =>
                navigate({
                  ...filters,
                  sort: event.target.value as LeadFilters["sort"],
                })
              }
            >
              <option value="newest">{copy("Newest first")}</option>
              <option value="oldest">{copy("Oldest first")}</option>
              <option value="updated">{copy("Recently updated")}</option>
            </SelectField>
          </div>
        </fieldset>
      </CollectionToolbar>
    </div>
  );
}
