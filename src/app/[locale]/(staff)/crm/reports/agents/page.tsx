import { getCrmCopy } from "@/i18n/crm-copy-server";
import type { Metadata } from "next";
import { AgentPerformancePage } from "@/features/reports/agent-performance/report-page";
import type { ReportSearchParams } from "@/features/reports/agent-performance/filters";

export async function generateMetadata(): Promise<Metadata> {
  const copy = await getCrmCopy();
  return {
    title: copy("Agent performance · Agency workspace"),
    robots: { index: false, follow: false },
  };
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<ReportSearchParams>;
}) {
  return <AgentPerformancePage searchParams={await searchParams} />;
}
