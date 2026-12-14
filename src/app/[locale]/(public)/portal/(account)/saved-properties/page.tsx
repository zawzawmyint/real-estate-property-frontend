import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { PublicSectionHeader } from "@/components/layout/public-section-header";
import { SavedResults } from "@/features/client-portal/account-results";
import { requireClient } from "@/features/client-portal/server";
import { accountHome, portalPage } from "@/features/client-portal/input";
export async function generateMetadata() {
  const t = await getTranslations("portal.saved");
  return { title: t("title") };
}
export default async function SavedPropertiesPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  await requireClient(accountHome);
  const t = await getTranslations("portal.saved");
  const page = portalPage((await searchParams).page);
  return (
    <>
      <PublicSectionHeader level={1} title={t("title")} className="mb-5" />
      <Suspense key={page} fallback={<p role="status">{t("loading")}</p>}>
        <SavedResults page={page} />
      </Suspense>
    </>
  );
}
