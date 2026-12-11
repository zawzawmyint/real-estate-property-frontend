"use client";
import { useCrmCopy } from "@/i18n/crm-copy";

import { useState, useTransition } from "react";
import { useSearchParams } from "next/navigation";
import { usePathname, useRouter } from "@/i18n/navigation";
import { SelectField } from "@/components/forms/fields";
import { CollectionToolbar } from "@/components/crm/collection-toolbar";
import { FilterPanel } from "@/components/layout/filter-panel";
import { Button } from "@/components/ui/button";
import { useClientReady } from "@/lib/use-client-ready";
import { taskHref, type TaskFilters } from "../data/filters";

export function TaskToolbar({
  filters,
  leadMode = false,
}: {
  filters: TaskFilters;
  leadMode?: boolean;
}) {
  const copy = useCrmCopy();
  const ready = useClientReady();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [status, setStatus] = useState(filters.status);
  const [due, setDue] = useState(filters.due);
  const [pending, startTransition] = useTransition();
  const prefix = leadMode ? "lead-task" : "task";
  const controls = (
    <>
      <SelectField
        id={`${prefix}-status`}
        label={copy("Task status")}
        fieldClassName={
          leadMode
            ? undefined
            : "sm:w-auto sm:flex-row sm:items-center sm:gap-4 sm:[&>label]:w-auto sm:[&>label]:shrink-0"
        }
        className={leadMode ? undefined : "w-full bg-card sm:w-52"}
        value={status}
        onChange={(event) => {
          const value = event.target.value as TaskFilters["status"];
          setStatus(value);
          if (value !== "open" && due === "overdue") setDue("all");
        }}
      >
        <option value="open">{copy("Open")}</option>
        <option value="completed">{copy("Completed")}</option>
        <option value="cancelled">{copy("Cancelled")}</option>
        <option value="all">{copy("All statuses")}</option>
      </SelectField>
      <SelectField
        id={`${prefix}-due`}
        label={copy("Due")}
        fieldClassName={
          leadMode
            ? undefined
            : "sm:w-auto sm:flex-row sm:items-center sm:gap-4 sm:[&>label]:w-auto sm:[&>label]:shrink-0"
        }
        className={leadMode ? undefined : "w-full bg-card sm:w-52"}
        value={due}
        onChange={(event) => {
          const value = event.target.value as TaskFilters["due"];
          setDue(value);
          if (value === "overdue") setStatus("open");
        }}
      >
        <option value="all">{copy("Any time")}</option>
        <option value="overdue">{copy("Overdue")}</option>
        <option value="today">{copy("Today · Dubai")}</option>
        <option value="upcoming">{copy("Upcoming")}</option>
      </SelectField>
      <Button type="submit" variant={leadMode ? "outline" : "default"}>
        {copy("Apply filters")}
      </Button>
    </>
  );
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (!ready || pending) return;
        startTransition(() =>
          router.push(
            taskHref(
              pathname,
              { ...filters, status, due },
              1,
              new URLSearchParams(params),
              leadMode,
            ),
          ),
        );
      }}
    >
      {leadMode ? (
        <FilterPanel
          disabled={!ready || pending}
          busy={pending}
          fieldsClassName="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
        >
          {controls}
        </FilterPanel>
      ) : (
        <CollectionToolbar>
          <fieldset
            disabled={!ready || pending}
            aria-busy={pending}
            className="flex min-w-0 flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center sm:gap-6"
          >
            {controls}
          </fieldset>
        </CollectionToolbar>
      )}
    </form>
  );
}
