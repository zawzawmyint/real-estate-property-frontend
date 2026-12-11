import type { CrmCopy } from "@/i18n/crm-copy";
import { getCrmCopy } from "@/i18n/crm-copy-server";
import { Link } from "@/i18n/navigation";
import { CollectionPagination } from "@/components/crm/collection-pagination";
import { DataTable, type DataColumn } from "@/components/crm/data-table";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  auditHref,
  auditTime,
  readable,
  targetHref,
  type AuditFilters,
} from "./filters";
import type { AuditEvent } from "./response";
import { getEvents } from "./server";
import { ChangeDetails } from "./change-details";
import { ResponseDenied } from "./access";

function target(row: AuditEvent, filters: AuditFilters, copy: CrmCopy) {
  const { type, id, label, available } = row.entity;
  const href = targetHref(type, id, available);

  return (
    <div className="grid max-w-sm gap-1 whitespace-normal wrap-anywhere">
      {href ? (
        <Link className="underline" href={href}>
          {label}
        </Link>
      ) : (
        <span>{label}</span>
      )}
      {!href && type !== "import" && (
        <small>{copy("Record unavailable")}</small>
      )}
      {row.import && (
        <>
          {row.import.createdCount !== null && (
            <span>
              {copy("{v0} records created", { v0: row.import.createdCount })}
            </span>
          )}
          <Link
            className="underline"
            href={auditHref({
              from: filters.from,
              to: filters.to,
              pageSize: filters.pageSize,
              page: 1,
              importId: row.import.id,
            })}
          >
            {copy("View import activity")}
          </Link>
        </>
      )}
    </div>
  );
}

export async function LogResults({ filters }: { filters: AuditFilters }) {
  const copy = await getCrmCopy();
  const result = await getEvents(filters);

  if (result.status === 401 || result.status === 403)
    return <ResponseDenied status={result.status} />;

  if (!result.data)
    return (
      <Alert variant="destructive">
        <AlertDescription>
          {copy(
            "Activity log unavailable. Use Refresh to try again with these filters.",
          )}
        </AlertDescription>
      </Alert>
    );

  const data = result.data;
  const columns: DataColumn<AuditEvent>[] = [
    {
      id: "time",
      header: copy("Time (Dubai)"),
      cell: (r) => (
        <time dateTime={r.occurredAt}>
          {auditTime(r.occurredAt, copy.locale)}
        </time>
      ),
    },
    {
      id: "actor",
      header: copy("Actor"),
      cell: (r) =>
        r.actor.kind === "staff"
          ? r.actor.name + " (" + readable(r.actor.role, copy.locale) + ")"
          : readable(r.actor.kind, copy.locale),
    },
    {
      id: "action",
      header: copy("Action"),
      cell: (r) => readable(r.action, copy.locale),
    },
    {
      id: "target",
      header: copy("Record"),
      cell: (r) => target(r, filters, copy),
    },
    {
      id: "changes",
      header: copy("Changes"),
      cell: (r) => <ChangeDetails changes={r.changes} />,
    },
  ];

  return (
    <section
      aria-label={copy("Recorded activity")}
      className="grid min-w-0 gap-4"
    >
      <p className="text-sm text-muted-foreground">
        {copy("Changes recorded from")}{" "}
        {auditTime(data.coverage.startedAt, copy.locale)} {copy("Dubai.")}
      </p>
      <DataTable
        label={copy("Activity log events")}
        variant="workspace"
        rows={data.items}
        columns={columns}
        getRowKey={(r) => r.id}
        empty={
          <p role="status">
            {copy("No recorded changes match these filters.")}
          </p>
        }
        renderMobile={(row) => (
          <dl className="grid gap-3 rounded-xl border bg-card p-4">
            {columns.map((c) => (
              <div key={c.id} className="min-w-0 wrap-anywhere">
                <dt className="text-sm text-muted-foreground">{c.header}</dt>
                <dd>{c.cell(row)}</dd>
              </div>
            ))}
          </dl>
        )}
      />
      <CollectionPagination
        variant="workspace"
        page={data.page}
        pageSize={data.pageSize}
        total={data.total}
        href={(page) => auditHref({ ...filters, page })}
      />
    </section>
  );
}
