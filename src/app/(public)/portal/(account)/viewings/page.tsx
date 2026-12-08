import { Suspense } from "react";
import Link from "next/link";
import { PublicSectionHeader } from "@/components/layout/public-section-header";
import { buttonVariants } from "@/components/ui/button-variants";
import { ViewingResults } from "@/features/client-portal/account-results";
import { RefreshView } from "@/features/client-portal/account-nav";
import { requireClient } from "@/features/client-portal/server";
import { portalPage } from "@/features/client-portal/input";
export const metadata = { title: "My viewings" };
export default async function MyViewingsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; scope?: string }>;
}) {
  await requireClient("/portal/viewings");
  const query = await searchParams;
  const scope = query.scope === "history" ? "history" : "upcoming";
  const page = portalPage(query.page);
  return (
    <>
      <PublicSectionHeader
        level={1}
        title="My viewings"
        description="All appointment times are shown in Dubai time."
        className="mb-4"
      />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <nav aria-label="Viewing period" className="flex gap-1">
          {(["upcoming", "history"] as const).map((value) => (
            <Link
              key={value}
              href={"/portal/viewings?scope=" + value}
              aria-current={value === scope ? "page" : undefined}
              className={buttonVariants({
                variant: value === scope ? "outline" : "ghost",
                size: "sm",
                className: "capitalize",
              })}
            >
              {value}
            </Link>
          ))}
        </nav>
        <RefreshView />
      </div>
      <Suspense
        key={scope + page}
        fallback={<p role="status">Loading viewings…</p>}
      >
        <ViewingResults page={page} scope={scope} />
      </Suspense>
    </>
  );
}
