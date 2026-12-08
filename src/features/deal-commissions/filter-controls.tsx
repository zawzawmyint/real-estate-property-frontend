"use client";

import { useRouter } from "next/navigation";
import { Suspense, use, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { SelectField, TextField } from "@/components/forms/fields";
import { FilterPanel } from "@/components/layout/filter-panel";
import { SearchPicker } from "@/features/leads/crm/search-picker";
import { useClientReady } from "@/lib/use-client-ready";
import { collectionLabels, paymentLabels } from "./input";
import { commissionQuery, parseCommissionFilters } from "./filters";
import { commissionsPath, DealLink } from "./presentation";
import type { DealFilters } from "./types";

export function CommissionFilterControls({
  filters,
  manager,
  initialAgentLabel,
}: {
  filters: DealFilters;
  manager: boolean;
  initialAgentLabel?: Promise<string | undefined>;
}) {
  const router = useRouter();
  const ready = useClientReady();
  const [pending, startTransition] = useTransition();
  const [agentId, setAgentId] = useState(filters.agentId ?? "");
  const [selectedLabel, setSelectedLabel] = useState<string>();
  const [error, setError] = useState("");

  return (
    <form
      method="get"
      action={commissionsPath}
      onSubmit={(event) => {
        event.preventDefault();
        if (!ready || pending) return;
        const fields = new FormData(event.currentTarget);
        const parsed = parseCommissionFilters(
          Object.fromEntries(
            [...fields.entries()].flatMap(([key, value]) =>
              typeof value === "string" && value ? [[key, value]] : [],
            ),
          ),
          manager,
        );
        if (!parsed) {
          setError(
            "Choose a valid closing date range. The end date must be on or after the start date.",
          );
          return;
        }
        setError("");
        const query = commissionQuery({
          ...parsed,
          agentId: manager && agentId ? agentId : undefined,
        });
        startTransition(() =>
          router.push(query ? `${commissionsPath}?${query}` : commissionsPath),
        );
      }}
    >
      <FilterPanel
        disabled={!ready || pending}
        busy={pending}
        fieldsClassName="sm:grid-cols-2 xl:grid-cols-5"
        after={
          <div className="flex flex-wrap items-center gap-2">
            <Button type="submit" disabled={!ready || pending}>
              Apply filters
            </Button>
            <DealLink href={commissionsPath} variant="ghost">
              Clear filters
            </DealLink>
          </div>
        }
      >
        <SelectField
          id="commission-status"
          name="status"
          label="Deal status"
          defaultValue={filters.status ?? "active"}
        >
          <option value="active">Active</option>
          <option value="void">Void</option>
        </SelectField>
        <SelectField
          id="commission-collection"
          name="collectionStatus"
          label="Collection"
          defaultValue={filters.collectionStatus ?? ""}
        >
          <option value="">All collection states</option>
          {Object.entries(collectionLabels).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </SelectField>
        <SelectField
          id="commission-payment"
          name="paymentStatus"
          label="Agent payment"
          defaultValue={filters.paymentStatus ?? ""}
        >
          <option value="">All payment states</option>
          {Object.entries(paymentLabels).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </SelectField>
        <TextField
          id="commission-closed-from"
          name="closedFrom"
          label="Closed from"
          type="date"
          defaultValue={filters.closedFrom}
        />
        <TextField
          id="commission-closed-to"
          name="closedTo"
          label="Closed through"
          type="date"
          defaultValue={filters.closedTo}
        />
        {manager && (
          <div className="min-w-0 sm:col-span-2 xl:col-span-5">
            <Suspense
              fallback={
                <p role="status" className="text-sm wrap-anywhere">
                  Agent · {agentId}
                </p>
              }
            >
              <CommissionAgentFilter
                agentId={agentId}
                selectedLabel={selectedLabel}
                initialAgentLabel={initialAgentLabel}
                disabled={!ready || pending}
                onChange={(id, agent) => {
                  setAgentId(id);
                  setSelectedLabel(agent?.name ?? "");
                }}
              />
            </Suspense>
          </div>
        )}
        {error && (
          <Alert variant="destructive" className="sm:col-span-2 xl:col-span-5">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
      </FilterPanel>
    </form>
  );
}

function CommissionAgentFilter({
  agentId,
  selectedLabel,
  initialAgentLabel,
  disabled,
  onChange,
}: {
  agentId: string;
  selectedLabel?: string;
  initialAgentLabel?: Promise<string | undefined>;
  disabled: boolean;
  onChange: (id: string, option?: { name: string }) => void;
}) {
  const initialLabel = initialAgentLabel ? use(initialAgentLabel) : undefined;
  const label = selectedLabel ?? initialLabel ?? agentId;

  return (
    <details className="min-w-0">
      <summary className="cursor-pointer text-sm font-medium wrap-anywhere">
        {agentId ? `Agent · ${label}` : "Agent"}
      </summary>
      <div className="mt-3 max-w-md">
        <SearchPicker
          kind="agent"
          emptyLabel="All agents"
          value={agentId}
          currentLabel={label}
          disabled={disabled}
          onChange={onChange}
        />
      </div>
    </details>
  );
}
