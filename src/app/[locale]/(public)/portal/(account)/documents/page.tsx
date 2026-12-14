import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { requireClient } from "@/features/client-portal/server";
import { documentsEnabled } from "@/features/documents/server";
import { DocumentSection, DocumentLoading } from "@/features/documents/section";
import { PublicSectionHeader } from "@/components/layout/public-section-header";

export async function generateMetadata() {
  const t = await getTranslations("portal.documents");
  return { title: t("title") };
}
export default async function DocumentsPage() {
  if (!(await documentsEnabled())) notFound();
  const client = await requireClient("/portal/documents");
  const t = await getTranslations("portal.documents");
  return (
    <>
      <PublicSectionHeader
        level={1}
        title={t("title")}
        description={t("description")}
        className="mb-6"
      />
      <Suspense fallback={<DocumentLoading />}>
        <DocumentSection scope={{ actorId: client.id }} />
      </Suspense>
    </>
  );
}
