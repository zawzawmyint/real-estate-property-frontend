"use client";
import { useCrmCopy } from "@/i18n/crm-copy";

import { buttonVariants } from "@/components/ui/button-variants";
import { DataTable, type DataColumn } from "@/components/crm/data-table";
import { CollectionPagination } from "@/components/crm/collection-pagination";
import { Link } from "@/i18n/navigation";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Icon } from "@/components/ui/icon";
import type { LeadList as LeadListData } from "../data/types";
import { leadQuery, leadsHref, type LeadFilters } from "../data/filters";
import { AssignmentDialog } from "./assignment-dialog";
import {
  StageBadge,
  TemperatureBadge,
  SourceBadge,
  LeadDate,
  AssigneeContext,
  budgetLabel,
} from "./lead-presentation";
type LeadRow = LeadListData["items"][number];

export function LeadList({
  result,
  filters,
  manager,
}: {
  result: LeadListData;
  filters: LeadFilters;
  manager: boolean;
}) {
  const copy = useCrmCopy();
  const [announcement, setAnnouncement] = useState("");
  const query = leadQuery(filters);
  const filtered = Boolean(
    filters.q ||
    filters.stage ||
    filters.source ||
    filters.agentId ||
    filters.duplicates ||
    filters.temperature,
  );
  const detail = (id: string) =>
    `/crm/leads/${id}?from=${encodeURIComponent(query)}`;
  const columns: DataColumn<LeadRow>[] = [
    {
      id: "lead",
      header: copy("Lead"),
      className: "min-w-40 max-w-64 whitespace-normal",
      cell: (lead) => (
        <div className="flex items-start gap-3">
          <Icon name="user" className="mt-0.5 size-4 text-primary" />
          <div className="min-w-0">
            <Link
              href={detail(lead.id)}
              className="font-semibold text-primary underline-offset-4 hover:underline break-words"
            >
              {lead.name}
            </Link>
            {lead.email && (
              <p className="mt-1 break-all text-xs text-muted-foreground">
                <bdi dir="ltr">{lead.email}</bdi>
              </p>
            )}
            {lead.phone && (
              <p className="mt-1 break-all text-xs text-muted-foreground">
                <bdi dir="ltr">{lead.phone}</bdi>
              </p>
            )}
            {lead.duplicateCount > 0 && (
              <Badge variant="outline" className="mt-2 whitespace-normal">
                {copy("Possible duplicates: {count}", {
                  count: lead.duplicateCount,
                })}
              </Badge>
            )}
          </div>
        </div>
      ),
    },
    {
      id: "property",
      header: copy("Property / Preference"),
      className: "min-w-40 max-w-60 whitespace-normal",
      cell: (lead) => (
        <>
          <p className="max-w-60 break-words">
            {lead.property?.title || copy("No property selected")}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {lead.purpose === "sale" ? copy("Buy") : copy("Rent")} ·{" "}
            {budgetLabel(lead.budgetFils, lead.purpose, copy)}
          </p>
        </>
      ),
    },
    {
      id: "source",
      header: copy("Source"),
      cell: (lead) => <SourceBadge source={lead.source} workspace />,
    },
    {
      id: "stage",
      header: copy("Stage"),
      cell: (lead) => (
        <div className="flex flex-wrap gap-2">
          <StageBadge stage={lead.stage} workspace />
          <TemperatureBadge temperature={lead.temperature} />
        </div>
      ),
    },
    ...(manager
      ? [
          {
            id: "assignee",
            header: copy("Assigned agent"),
            className: "min-w-32 max-w-44 whitespace-normal",
            cell: (lead: LeadRow) => (
              <AssigneeContext lead={lead} manager={manager} />
            ),
          },
        ]
      : []),
    {
      id: "received",
      header: copy("Received"),
      className: "whitespace-nowrap text-xs text-muted-foreground",
      cell: (lead) => <LeadDate value={lead.createdAt} />,
    },
    ...(manager
      ? [
          {
            id: "assignment",
            header: (
              <span className="sr-only">{copy("Assignment actions")}</span>
            ),
            cell: (lead: LeadRow) => (
              <AssignmentDialog
                lead={lead}
                onSaved={(_, message) => setAnnouncement(message)}
              />
            ),
          },
        ]
      : []),
  ];
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
        <p>
          {filtered
            ? copy("Leads matching filters: {count}", { count: result.total })
            : copy("Leads: {count}", { count: result.total })}
        </p>
        {manager && result.unassignedCount !== null && (
          <Badge variant="outline">
            {copy("Unassigned: {count}", { count: result.unassignedCount })}
          </Badge>
        )}
      </div>
      <p role="status" className="sr-only">
        {announcement}
      </p>
      <DataTable
        variant="workspace"
        rows={result.items}
        columns={columns}
        getRowKey={(lead) => lead.id}
        label={copy("Leads")}
        empty={
          <div className="rounded-xl border border-dashed border-border bg-card px-6 py-14 text-center">
            <h2 className="text-xl font-semibold">
              {filtered
                ? copy("No leads match your filters.")
                : filters.view === "unassigned"
                  ? copy("All inquiries have been assigned.")
                  : filters.view === "mine"
                    ? copy("No leads assigned to you yet.")
                    : copy("No leads yet.")}
            </h2>
            <p className="mt-3 text-sm text-muted-foreground">
              {filtered
                ? copy("Try broadening your search or clearing filters.")
                : copy("New leads will appear here when they are received.")}
            </p>
            {filtered && (
              <Link
                href={leadsHref({
                  view: filters.view,
                  sort: "newest",
                  page: 1,
                })}
                className={buttonVariants({
                  variant: "outline",
                  className: "mt-4",
                })}
              >
                {copy("Clear filters")}
              </Link>
            )}
          </div>
        }
        renderMobile={(lead) => (
          <article className="min-w-0 rounded-xl border border-border bg-card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <Link
                href={detail(lead.id)}
                className="min-w-0 break-words font-semibold text-primary"
              >
                {lead.name}
              </Link>
              <StageBadge stage={lead.stage} workspace />
            </div>
            {lead.email && (
              <p className="mt-2 break-all text-sm text-muted-foreground">
                <bdi dir="ltr">{lead.email}</bdi>
              </p>
            )}
            {lead.phone && (
              <p className="mt-1 break-all text-sm text-muted-foreground">
                <bdi dir="ltr">{lead.phone}</bdi>
              </p>
            )}
            <p className="mt-5 break-words text-sm">
              {lead.duplicateCount > 0 && (
                <Badge variant="outline" className="mb-2 whitespace-normal">
                  {copy("Possible duplicates: {count}", {
                    count: lead.duplicateCount,
                  })}
                </Badge>
              )}
              {lead.property?.title || copy("No property selected")}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {lead.purpose === "sale" ? copy("Buy") : copy("Rent")} ·{" "}
              {budgetLabel(lead.budgetFils, lead.purpose, copy)}
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4 text-xs text-muted-foreground">
              <div className="flex flex-wrap gap-2">
                <SourceBadge source={lead.source} workspace />
                <TemperatureBadge temperature={lead.temperature} />
              </div>
              <LeadDate value={lead.createdAt} />
            </div>
            {manager && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <p className="min-w-0 break-words text-xs text-muted-foreground">
                  <AssigneeContext lead={lead} manager={manager} />
                </p>
                <AssignmentDialog
                  lead={lead}
                  onSaved={(_, message) => setAnnouncement(message)}
                />
              </div>
            )}
          </article>
        )}
      />
      <CollectionPagination
        variant="workspace"
        page={result.page}
        pageSize={result.pageSize}
        total={result.total}
        href={(page) => leadsHref({ ...filters, page })}
        showTotal
      />
    </div>
  );
}
