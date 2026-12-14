import { getLocale, getTranslations } from "next-intl/server";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PublicSectionHeader } from "@/components/layout/public-section-header";
import { ApiError } from "@/lib/api/transport";
import {
  getPublicAgent,
  getPublicAgency,
} from "@/features/agency/data/queries";
import { AgentProfile } from "@/features/agency/public/agent-profile";
import { AgencyUnavailable } from "@/features/agency/public/agency-states";

type Props = { params: Promise<{ slug: string }> };

async function readProfile(slug: string) {
  try {
    return await getPublicAgent(slug, await getLocale());
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    return null;
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const t = await getTranslations("public.agentPage");
  const { slug } = await params;
  const [agent, agency] = await Promise.all([
    readProfile(slug),
    getLocale()
      .then(getPublicAgency)
      .catch(() => null),
  ]);
  return {
    title: agent ? t("profileTitle", { name: agent.name }) : t("unavailable"),
    description: agent?.introduction ?? t("unavailableDescription"),
    robots:
      agent && agency && !agency.isDemo && !agent.isDemo
        ? undefined
        : { index: false, follow: true },
  };
}

export default async function AgentPage({ params }: Props) {
  const t = await getTranslations("public.agentPage");
  const { slug } = await params;
  // Resolve publication before rendering a stream boundary, preserving a real 404.
  const agent = await readProfile(slug);

  return (
    <main id="main-content">
      {agent ? (
        <AgentProfile agent={agent} />
      ) : (
        <div className="public-container py-12 sm:py-16">
          <PublicSectionHeader level={1} title={t("unavailable")} />
          <AgencyUnavailable profile />
        </div>
      )}
    </main>
  );
}
