import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { PublicSectionHeader } from "@/components/layout/public-section-header";
import { buttonVariants } from "@/components/ui/button-variants";

export default function AgentNotFound() {
  const t = useTranslations("public.agentMissing");
  return (
    <main id="main-content" className="public-container py-16 sm:py-24">
      <PublicSectionHeader
        level={1}
        eyebrow={t("eyebrow")}
        title={t("title")}
        description={t("description")}
        className="max-w-2xl"
      />
      <div className="flex flex-wrap gap-3">
        <Link href="/agents" className={buttonVariants()}>
          {t("agents")}
        </Link>
        <Link
          href="/contact"
          className={buttonVariants({ variant: "outline" })}
        >
          {t("contact")}
        </Link>
      </div>
    </main>
  );
}
