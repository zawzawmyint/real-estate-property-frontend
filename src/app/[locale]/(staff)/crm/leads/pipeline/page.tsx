import { getCrmCopy } from "@/i18n/crm-copy-server";
import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { parsePipelineFilters } from "@/features/leads/data/pipeline";
import { LeadFilters } from "@/features/leads/crm/lead-filters";
import {
  CreateLeadAction,
  InvalidLeadFilters,
} from "@/features/leads/crm/lead-inventory";
import {
  PipelineFilterRegion,
  PipelineResultRegion,
} from "@/features/leads/crm/pipeline/pipeline-regions";
import { PipelineLoading } from "@/features/leads/crm/pipeline/pipeline-loading";

export async function generateMetadata(): Promise<Metadata> {
  const copy = await getCrmCopy();
  return {
    title: copy("Sales pipeline · Agency workspace"),
    robots: { index: false, follow: false },
  };
}

export default async function PipelinePage({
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
  const queryString = query.toString();
  let filters;
  try {
    filters = parsePipelineFilters(queryString, "manager");
  } catch {
    return (
      <main id="main-content" className="min-w-0 flex-1 p-6 sm:p-8">
        <PageHeader variant="workspace" title={copy("Sales pipeline")} />
        <InvalidLeadFilters />
      </main>
    );
  }
  return (
    <main id="main-content" className="min-w-0 flex-1 px-4 py-8 sm:px-8">
      <PageHeader
        variant="workspace"
        title={copy("Sales pipeline")}
        description={copy("Give every opportunity a clear next step.")}
        actions={
          <Suspense
            fallback={
              <Skeleton
                className="h-11 w-32"
                aria-label={copy("Checking lead permissions")}
              />
            }
          >
            <CreateLeadAction />
          </Suspense>
        }
      />
      <div className="min-w-0 space-y-6">
        <Suspense
          fallback={
            <LeadFilters
              filters={filters}
              manager={false}
              checkingSession
              pipeline
            />
          }
        >
          <PipelineFilterRegion query={queryString} />
        </Suspense>
        <Suspense key={queryString} fallback={<PipelineLoading />}>
          <PipelineResultRegion query={queryString} />
        </Suspense>
      </div>
    </main>
  );
}
