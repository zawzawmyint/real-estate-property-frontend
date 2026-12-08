import { Suspense } from "react";
import { PublicSectionHeader } from "@/components/layout/public-section-header";
import { SavedResults } from "@/features/client-portal/account-results";
import { requireClient } from "@/features/client-portal/server";
import { accountHome, portalPage } from "@/features/client-portal/input";
export const metadata = { title: "Saved properties" };
export default async function SavedPropertiesPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  await requireClient(accountHome);
  const page = portalPage((await searchParams).page);
  return (
    <>
      <PublicSectionHeader
        level={1}
        title="Saved properties"
        className="mb-5"
      />
      <Suspense
        key={page}
        fallback={<p role="status">Loading saved properties…</p>}
      >
        <SavedResults page={page} />
      </Suspense>
    </>
  );
}
