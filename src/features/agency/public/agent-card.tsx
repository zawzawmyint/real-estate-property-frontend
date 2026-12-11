import { useLocale, useTranslations } from "next-intl";
import { editorialLanguage, spokenLanguageLabel } from "./editorial-language";
import { Link } from "@/i18n/navigation";
import { buttonVariants } from "@/components/ui/button-variants";
import type { PublicAgentSummary } from "../data/types";
import { AgentPortrait } from "./agent-portrait";

export function AgentCard({
  agent,
  priority = false,
}: {
  agent: PublicAgentSummary;
  priority?: boolean;
}) {
  const href = `/agents/${agent.slug}`;
  const t = useTranslations("public.agentCard");
  const list = new Intl.ListFormat(useLocale());
  const languages = useTranslations("public.spokenLanguage");

  return (
    <article className="flex min-w-0 flex-col overflow-hidden rounded-lg border border-border bg-card">
      <AgentPortrait
        agent={agent}
        priority={priority}
        className="aspect-[7/6] [&_img]:object-top"
      />
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <h2 className="display-heading text-2xl leading-tight break-words">
          <Link
            href={href}
            className="rounded-sm hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
          >
            <bdi>{agent.name}</bdi>
          </Link>
        </h2>
        <p
          {...editorialLanguage(agent.resolvedLanguages?.title)}
          className="mt-2 text-sm leading-6 break-words text-muted-foreground"
        >
          {agent.title}
        </p>
        {agent.specialties.length > 0 && (
          <ul
            {...editorialLanguage(agent.resolvedLanguages?.specialties)}
            aria-label={t("specialties")}
            className="mt-4 flex flex-wrap gap-2"
          >
            {agent.specialties.slice(0, 2).map((specialty) => (
              <li
                key={specialty}
                className="max-w-full rounded-md bg-muted px-2.5 py-1 text-xs leading-5 break-words text-foreground"
              >
                {specialty}
              </li>
            ))}
          </ul>
        )}
        {agent.languages?.length > 0 && (
          <p className="mt-4 text-sm leading-6 break-words text-muted-foreground">
            <span className="font-semibold">{t("languages")}</span>{" "}
            <bdi>
              {list.format(
                agent.languages.map((language) =>
                  spokenLanguageLabel(language, languages),
                ),
              )}
            </bdi>
          </p>
        )}
        <div className="flex-1" />
        <Link
          href={href}
          aria-label={t("viewNamed", { name: agent.name })}
          className={buttonVariants({
            variant: "outline",
            className: "mt-6 w-full gap-3",
          })}
        >
          {t("view")}{" "}
          <span aria-hidden="true" className="cn-rtl-flip">
            →
          </span>
        </Link>
      </div>
    </article>
  );
}
