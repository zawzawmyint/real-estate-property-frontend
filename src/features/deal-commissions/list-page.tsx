import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { DataTable, type DataColumn } from "@/components/crm/data-table";
import { CollectionPagination } from "@/components/crm/collection-pagination";
import { Badge } from "@/components/ui/badge";
import { ApiError } from "@/lib/api/transport";
import { requireStaffSession } from "@/lib/auth/server";
import type { StaffSession } from "@/lib/auth/transport";
import { getAgentPerformanceReport } from "@/features/reports/agent-performance/server";
import { dubaiDate } from "@/features/viewings/data/calendar";
import { CommissionFilterControls } from "./filter-controls";
import {
  commissionQuery,
  parseCommissionFilters,
  type CommissionSearch,
} from "./filters";
import { formatAed } from "./input";
import {
  BusinessDate,
  CollectionBadge,
  CommissionNotice,
  commissionsPath,
  DealLink,
  Facts,
  PaymentBadge,
} from "./presentation";
import { getDealList } from "./server";
import type { DealFilters, DealList, DealListItem } from "./types";

const summaryLabels = {
  commissionFils: "Agency commission",
  collectedFils: "Collected",
  collectionOutstandingFils: "Collection outstanding",
  agencyRetainedFils: "Agency retained",
  agentEntitlementFils: "Agent entitlement",
  paidFils: "Agent paid",
  agentOutstandingFils: "Agent outstanding",
  eligiblePayoutFils: "Available to pay",
} as const;
const agencySummaryKeys = [
  "commissionFils",
  "collectedFils",
  "collectionOutstandingFils",
  "agencyRetainedFils",
] as const;
const agentSummaryKeys = [
  "agentEntitlementFils",
  "paidFils",
  "agentOutstandingFils",
  "eligiblePayoutFils",
] as const;

function filterHref(filters: DealFilters, page?: number) {
  const query = commissionQuery(filters, page);
  return query ? `${commissionsPath}?${query}` : commissionsPath;
}

function dealTitle(row: DealListItem, manager: boolean) {
  return (
    <div className="min-w-40 max-w-72 whitespace-normal wrap-anywhere">
      <Link
        href={`${commissionsPath}/${row.id}`}
        className="font-medium text-primary underline-offset-4 hover:underline"
      >
        {row.property.title}
      </Link>
      <p className="mt-0.5 text-xs text-muted-foreground">
        {row.purpose === "sale" ? "Sale" : "Rental"}
        {manager && "leadLabel" in row ? ` · ${row.leadLabel}` : ""}
      </p>
      {row.status === "void" && (
        <Badge variant="outline" className="mt-1">
          Void
        </Badge>
      )}
    </div>
  );
}

async function CommissionResults({
  filters,
  manager,
  deals,
}: {
  filters: DealFilters;
  manager: boolean;
  deals: Promise<DealList>;
}) {
  let result;
  try {
    result = await deals;
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect("/login");
    if (error instanceof ApiError && error.status === 403)
      return (
        <CommissionNotice message="Your account cannot view these commission records." />
      );
    return (
      <CommissionNotice message="Commissions could not be loaded." retry />
    );
  }

  const { items, total, page, pageSize, summary } = result;
  const filtered = Boolean(
    filters.status === "void" ||
    filters.collectionStatus ||
    filters.paymentStatus ||
    filters.closedFrom ||
    filters.closedTo ||
    filters.agentId,
  );
  const columns: DataColumn<DealListItem>[] = [
    { id: "deal", header: "Deal", cell: (row) => dealTitle(row, manager) },
    {
      id: "closed",
      header: "Closed",
      cell: (row) => <BusinessDate value={row.closedOn} />,
    },
    ...(manager
      ? [
          {
            id: "agent",
            header: "Agent",
            cell: (row: DealListItem) =>
              "agent" in row && (
                <span className="block min-w-36 max-w-44 whitespace-normal wrap-anywhere">
                  {row.agent.name}
                </span>
              ),
          },
          {
            id: "commission",
            header: "Commission",
            cell: (row: DealListItem) =>
              "commissionFils" in row && formatAed(row.commissionFils),
          },
        ]
      : []),
    {
      id: "collection",
      header: "Collection",
      cell: (row) => <CollectionBadge value={row.collectionStatus} />,
    },
    {
      id: "payment",
      header: "Agent payment",
      cell: (row) => <PaymentBadge value={row.paymentStatus} />,
    },
    {
      id: "entitlement",
      header: "Agent entitlement",
      cell: (row) => formatAed(row.agentEntitlementFils),
    },
    {
      id: "outstanding",
      header: "Agent outstanding",
      cell: (row) => formatAed(row.agentOutstandingFils),
    },
  ];

  return (
    <section aria-label="Commission results" className="min-w-0 space-y-4">
      <section aria-labelledby="commission-summary" className="space-y-3">
        <h2 id="commission-summary" className="text-base font-semibold">
          Filtered totals
        </h2>
        {manager && "commissionFils" in summary && (
          <div className="rounded-xl border border-border bg-card p-4">
            <Facts
              className="sm:grid-cols-2 xl:grid-cols-4"
              items={agencySummaryKeys.map((key) => [
                summaryLabels[key],
                formatAed(summary[key]),
              ])}
            />
          </div>
        )}
        <div className="rounded-xl border border-border bg-card p-4">
          <Facts
            className="sm:grid-cols-2 xl:grid-cols-4"
            items={agentSummaryKeys.map((key) => [
              summaryLabels[key],
              formatAed(summary[key]),
            ])}
          />
        </div>
      </section>
      <DataTable
        label="Deal commissions"
        scrollLabel="Commission columns"
        mobileBreakpoint="xl"
        variant="workspace"
        rows={items}
        columns={columns}
        getRowKey={(row) => row.id}
        empty={
          <p role="status" className="py-2">
            {total > 0
              ? "There are no deals on this page."
              : filtered
                ? "No commission records match these filters."
                : manager
                  ? "No active commission records. Open a Won lead to record a deal."
                  : "You have no active commission records."}
          </p>
        }
        renderMobile={(row) => (
          <article className="space-y-3 rounded-xl border border-border bg-card p-4">
            {dealTitle(row, manager)}
            <Facts
              className="grid-cols-1 min-[380px]:grid-cols-2"
              items={columns
                .slice(1)
                .map((column) => [String(column.header), column.cell(row)])}
            />
          </article>
        )}
      />
      <CollectionPagination
        variant="workspace"
        page={page}
        pageSize={pageSize}
        total={total}
        href={(next) => filterHref(filters, next)}
      />
    </section>
  );
}

async function resolveAgentLabel(
  agentId: string,
  staff: StaffSession,
  deals: Promise<DealList>,
) {
  const result = await deals.catch(() => undefined);
  for (const item of result?.items ?? []) {
    if (!("agent" in item)) continue;
    const agent = item.agent;
    if (
      agent &&
      typeof agent === "object" &&
      "id" in agent &&
      agent.id === agentId &&
      "name" in agent &&
      typeof agent.name === "string"
    )
      return agent.name;
  }

  const today = dubaiDate();
  const lookup = await getAgentPerformanceReport(
    { agentId, from: today, to: today, page: 1, pageSize: 25 },
    staff,
  ).catch(() => undefined);
  if (lookup && "report" in lookup)
    return lookup.report.agentOptions.find((agent) => agent.id === agentId)
      ?.name;
}

export async function CommissionListPage({
  search,
}: {
  search: CommissionSearch;
}) {
  const staff = await requireStaffSession();
  const manager = staff.role !== "agent";
  const filters = parseCommissionFilters(search, manager);
  const key = filters ? commissionQuery(filters) : "";
  const formKey = filters
    ? commissionQuery({ ...filters, page: undefined })
    : "";
  const deals = filters ? getDealList(key) : undefined;

  return (
    <main
      id="main-content"
      className="min-w-0 flex-1 space-y-5 px-4 py-6 sm:px-8"
    >
      <PageHeader
        title={manager ? "Commissions" : "My commissions"}
        variant="workspace"
        description={
          manager
            ? "Track agency commission collection and recorded agent payments."
            : "Review your commission entitlement and recorded agent payments."
        }
        actions={
          manager && (
            <DealLink href="/crm/leads?stage=won">View Won leads</DealLink>
          )
        }
      />
      {filters && deals ? (
        <>
          <CommissionFilterControls
            key={`filters:${staff.id}:${formKey}`}
            filters={filters}
            manager={manager}
            initialAgentLabel={
              filters.agentId
                ? resolveAgentLabel(filters.agentId, staff, deals)
                : undefined
            }
          />
          <Suspense
            key={`results:${staff.id}:${key}`}
            fallback={
              <p
                role="status"
                className="rounded-xl border border-border bg-card p-5 text-sm text-muted-foreground"
              >
                Loading commissions…
              </p>
            }
          >
            <CommissionResults
              filters={filters}
              manager={manager}
              deals={deals}
            />
          </Suspense>
        </>
      ) : (
        <CommissionNotice
          message="These commission filters are invalid."
          resetHref={commissionsPath}
        />
      )}
    </main>
  );
}
