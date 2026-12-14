import { getTranslations } from "next-intl/server";
import { getLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getPublicAgents } from "../data/queries";
import { buttonVariants } from "@/components/ui/button-variants";
import { AgentCard } from "./agent-card";
import { AgencyUnavailable, DemoDisclosure } from "./agency-states";

export async function AgentDirectory() {
  const t = await getTranslations("public.agentDirectory");
  let directory;
  try {
    directory = await getPublicAgents(await getLocale());
  } catch {
    return <AgencyUnavailable />;
  }

  if (directory.items.length === 0) {
    return (
      <div className="rounded-xl border border-border bg-card px-6 py-12 text-center sm:p-16">
        <h2 className="display-heading text-3xl">{t("preparing")}</h2>
        <p className="mx-auto mt-4 max-w-lg leading-7 text-muted-foreground">
          {t("empty")}
        </p>
        <Link href="/contact" className={buttonVariants({ className: "mt-6" })}>
          {t("contact")}
        </Link>
      </div>
    );
  }

  return (
    <>
      {directory.items.some((agent) => agent.isDemo) && (
        <div className="mb-6 rounded-lg border border-border px-4 py-3">
          <DemoDisclosure />
        </div>
      )}
      <div className="grid items-stretch gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
        {directory.items.map((agent, index) => (
          <AgentCard key={agent.slug} agent={agent} priority={index === 0} />
        ))}
      </div>
    </>
  );
}
