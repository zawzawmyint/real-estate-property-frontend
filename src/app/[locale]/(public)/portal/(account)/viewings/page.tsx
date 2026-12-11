import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { Link } from "@/i18n/navigation";
import { PublicSectionHeader } from "@/components/layout/public-section-header";
import { buttonVariants } from "@/components/ui/button-variants";
import { ViewingResults } from "@/features/client-portal/account-results";
import { RefreshView } from "@/features/client-portal/account-nav";
import { requireClient } from "@/features/client-portal/server";
import { portalPage } from "@/features/client-portal/input";
export async function generateMetadata() {
  const t = await getTranslations("portal.viewings");
  return { title: t("title") };
}
export default async function MyViewingsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; scope?: string }>;
}) {
  await requireClient("/portal/viewings");
  const t = await getTranslations("portal.viewings");
  const query = await searchParams;
  const scope = query.scope === "history" ? "history" : "upcoming";
  const page = portalPage(query.page);
  return (
    <>
      <PublicSectionHeader
        level={1}
        title={t("title")}
        description={t("description")}
        className="mb-4"
      />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <nav aria-label={t("period")} className="flex gap-1">
          {(["upcoming", "history"] as const).map((value) => (
            <Link
              key={t(value)}
              href={"/portal/viewings?scope=" + value}
              aria-current={value === scope ? "page" : undefined}
              className={buttonVariants({
                variant: value === scope ? "outline" : "ghost",
                size: "sm",
                className: "capitalize",
              })}
            >
              {t(value)}
            </Link>
          ))}
        </nav>
        <RefreshView />
      </div>
      <Suspense
        key={scope + page}
        fallback={<p role="status">{t("loading")}</p>}
      >
        <ViewingResults page={page} scope={scope} />
      </Suspense>
    </>
  );
}
