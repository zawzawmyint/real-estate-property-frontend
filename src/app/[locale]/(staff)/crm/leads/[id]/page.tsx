import { getLocale } from "next-intl/server";

import { getCrmCopy } from "@/i18n/crm-copy-server";
import { buttonVariants } from "@/components/ui/button-variants";
import { Link } from "@/i18n/navigation";
import { Suspense } from "react";
import { dubaiDate, validDate } from "@/features/viewings/data/calendar";
import { ViewingToolbar } from "@/features/viewings/crm/calendar";
import {
  ViewingLoading,
  ViewingResults,
} from "@/features/viewings/crm/results";
import { notFound } from "next/navigation";
import { redirect } from "@/i18n/navigation";
import { z } from "zod";
import { requireStaffSession } from "@/lib/auth/server";
import { getStaffLead, getStaffActivity } from "@/features/leads/data/server";
import { LeadApiError } from "@/features/leads/data/request";
import { safeLeadReturn } from "@/features/leads/data/filters";
import { LeadDetail } from "@/features/leads/crm/lead-detail";
import { getLeadPortalState } from "@/features/client-portal/server";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { parseTaskFilters, taskHref } from "@/features/tasks/data/filters";
import { TaskToolbar } from "@/features/tasks/crm/task-toolbar";
import { TaskLoading, TaskResults } from "@/features/tasks/crm/results";
import { getDealByLead } from "@/features/deal-commissions/server";
import { DocumentSection, DocumentLoading } from "@/features/documents/section";
export default async function LeadDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const copy = await getCrmCopy();
  const staff = await requireStaffSession();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const query = await searchParams;
  const taskFilters = parseTaskFilters(query, true);
  const taskKey = `${id}-${taskFilters.status}-${taskFilters.due}-${taskFilters.page}`;
  const existingParams = new URLSearchParams();
  for (const [key, value] of Object.entries(query))
    if (typeof value === "string") existingParams.set(key, value);
  const date =
    typeof query.date === "string" && validDate(query.date)
      ? query.date
      : dubaiDate();
  const status =
    typeof query.status === "string" &&
    ["scheduled", "completed", "cancelled"].includes(query.status)
      ? query.status
      : "";
  let lead, activity;
  try {
    [lead, activity] = await Promise.all([
      getStaffLead(id),
      getStaffActivity(id),
    ]);
  } catch (error) {
    if (error instanceof LeadApiError && error.status === 401)
      redirect({ href: "/login", locale: await getLocale() });
    return (
      <main id="main-content" className="min-w-0 flex-1 px-4 py-10 sm:px-8">
        <Alert variant="destructive">
          <AlertDescription>
            {error instanceof LeadApiError && [403, 404].includes(error.status)
              ? copy("This lead is no longer available to your account")
              : copy("This lead could not be loaded.")}{" "}
            <Link href="/crm/leads" className="underline">
              {copy("Back to leads")}
            </Link>
            {!(
              error instanceof LeadApiError && [403, 404].includes(error.status)
            ) && (
              <Link
                href={`/crm/leads/${id}`}
                className={buttonVariants({
                  variant: "outline",
                  className: "ms-4",
                })}
              >
                {copy("Retry")}
              </Link>
            )}
          </AlertDescription>
        </Alert>
      </main>
    );
  }
  const dealLookup =
    staff.role !== "agent"
      ? await getDealByLead(id).catch(() => null)
      : undefined;
  return (
    <LeadDetail
      key={id}
      initialLead={lead}
      initialActivity={activity}
      portalStatus={
        staff.role !== "agent" || lead.assignedAgent?.id === staff.id
          ? getLeadPortalState(id)
          : undefined
      }
      manager={staff.role !== "agent"}
      dealLookup={dealLookup}
      documents={
        staff.role !== "agent" || lead.assignedAgent?.id === staff.id ? (
          <Suspense fallback={<DocumentLoading />}>
            <DocumentSection
              scope={{ leadId: id, actorId: staff.id }}
              dealId={dealLookup?.deal?.id}
              enquiry={lead.name}
            />
          </Suspense>
        ) : null
      }
      back={safeLeadReturn(query.from, staff.role)}
      saved={query.saved === "1"}
      tasks={
        taskFilters.valid ? (
          <>
            <TaskToolbar
              key={`toolbar-${taskKey}`}
              filters={taskFilters}
              leadMode
            />
            <Suspense key={taskKey} fallback={<TaskLoading />}>
              <TaskResults filters={taskFilters} leadId={id} />
            </Suspense>
          </>
        ) : (
          <Alert variant="destructive">
            <AlertDescription>
              {copy("These task filters are invalid.")}{" "}
              <Link
                href={taskHref(
                  `/crm/leads/${id}`,
                  { status: "open", due: "all", page: 1, valid: true },
                  1,
                  existingParams,
                  true,
                )}
                className={buttonVariants({ variant: "outline" })}
              >
                {copy("Reset task filters")}
              </Link>
            </AlertDescription>
          </Alert>
        )
      }
      viewings={
        <>
          <ViewingToolbar
            key={`${date}-${status}`}
            date={date}
            status={status}
            leadId={id}
          />
          <Suspense
            key={`${id}-${date}-${status}`}
            fallback={<ViewingLoading />}
          >
            <ViewingResults date={date} status={status} leadId={id} />
          </Suspense>
        </>
      }
    />
  );
}
