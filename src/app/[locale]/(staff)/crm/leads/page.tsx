import { getCrmCopy } from "@/i18n/crm-copy-server";
import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { parseLeadFilters } from "@/features/leads/data/filters";
import { LeadFilters } from "@/features/leads/crm/lead-filters";
import { LeadLoading } from "@/features/leads/crm/lead-loading";
import {
  LeadFilterRegion,
  LeadResultRegion,
  CreateLeadAction,
  InvalidLeadFilters,
} from "@/features/leads/crm/lead-inventory";

export async function generateMetadata(): Promise<Metadata> {
  const copy = await getCrmCopy();
  return {
    title: copy("Leads · Agency workspace"),
    robots: { index: false, follow: false },
  };
}

export default async function LeadsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const copy = await getCrmCopy();
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(await searchParams)) {
    if (Array.isArray(value)) value.forEach((item) => query.append(key, item));
    else if (typeof value === "string") query.set(key, value);
  }

  // Construct only inert controls here. Verified regions resolve role-specific
  // defaults and validate Agent restrictions before fetching data.
  let provisionalFilters;
  try {
    provisionalFilters = parseLeadFilters(query, "manager");
  } catch {
    return (
      <main id="main-content" className="min-w-0 flex-1 p-6 sm:p-8">
        <PageHeader title={copy("Leads")} variant="workspace" />
        <InvalidLeadFilters />
      </main>
    );
  }
  const queryString = query.toString();

  return (
    <main id="main-content" className="min-w-0 flex-1 px-4 py-6 sm:px-8">
      <PageHeader
        variant="workspace"
        title={copy("Leads")}
        description={copy("Turn every inquiry into a thoughtful next step.")}
        actions={
          <Suspense
            fallback={
              <Skeleton
                className="h-11 w-32"
                aria-label={copy("Checking lead permissions")}
              />
            }
          >
            <CreateLeadAction query={queryString} />
          </Suspense>
        }
      />
      <div className="space-y-4">
        <Suspense
          fallback={
            <LeadFilters
              filters={provisionalFilters}
              manager={false}
              checkingSession
            />
          }
        >
          <LeadFilterRegion query={queryString} />
        </Suspense>
        <Suspense key={queryString} fallback={<LeadLoading />}>
          <LeadResultRegion query={queryString} />
        </Suspense>
      </div>
    </main>
  );
}
