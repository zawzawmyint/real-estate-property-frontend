"use client";
import { useCrmCopy } from "@/i18n/crm-copy";

import { useRouter } from "@/i18n/navigation";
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
  const copy = useCrmCopy();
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
            copy(
              "Choose a valid closing date range. The end date must be on or after the start date.",
            ),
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
              {copy("Apply filters")}
            </Button>
            <DealLink href={commissionsPath} variant="ghost">
              {copy("Clear filters")}
            </DealLink>
          </div>
        }
      >
        <SelectField
          id="commission-status"
          name="status"
          label={copy("Deal status")}
          defaultValue={filters.status ?? "active"}
        >
          <option value="active">{copy("Active")}</option>
          <option value="void">{copy("Void")}</option>
        </SelectField>
        <SelectField
          id="commission-collection"
          name="collectionStatus"
          label={copy("Collection")}
          defaultValue={filters.collectionStatus ?? ""}
        >
          <option value="">{copy("All collection states")}</option>
          {Object.entries(collectionLabels).map(([key, label]) => (
            <option key={key} value={key}>
              {copy(label)}
            </option>
          ))}
        </SelectField>
        <SelectField
          id="commission-payment"
          name="paymentStatus"
          label={copy("Agent payment")}
          defaultValue={filters.paymentStatus ?? ""}
        >
          <option value="">{copy("All payment states")}</option>
          {Object.entries(paymentLabels).map(([key, label]) => (
            <option key={key} value={key}>
              {copy(label)}
            </option>
          ))}
        </SelectField>
        <TextField
          id="commission-closed-from"
          name="closedFrom"
          label={copy("Closed from")}
          type="date"
          defaultValue={filters.closedFrom}
        />
        <TextField
          id="commission-closed-to"
          name="closedTo"
          label={copy("Closed through")}
          type="date"
          defaultValue={filters.closedTo}
        />
        {manager && (
          <div className="min-w-0 sm:col-span-2 xl:col-span-5">
            <Suspense
              fallback={
                <p role="status" className="text-sm wrap-anywhere">
                  {copy("Agent · {v0}", { v0: agentId })}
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
  const copy = useCrmCopy();
  const initialLabel = initialAgentLabel ? use(initialAgentLabel) : undefined;
  const label = selectedLabel ?? initialLabel ?? agentId;

  return (
    <details className="min-w-0">
      <summary className="cursor-pointer text-sm font-medium wrap-anywhere">
        {agentId ? copy("Agent · {v0}", { v0: String(label) }) : copy("Agent")}
      </summary>
      <div className="mt-3 max-w-md">
        <SearchPicker
          kind="agent"
          emptyLabel={copy("All agents")}
          value={agentId}
          currentLabel={label}
          disabled={disabled}
          onChange={onChange}
        />
      </div>
    </details>
  );
}
