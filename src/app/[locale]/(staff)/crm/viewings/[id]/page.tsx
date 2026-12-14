import { getLocale } from "next-intl/server";

import { getCrmCopy } from "@/i18n/crm-copy-server";
import { buttonVariants } from "@/components/ui/button-variants";
import { Link } from "@/i18n/navigation";
import { notFound } from "next/navigation";
import { redirect } from "@/i18n/navigation";
import { z } from "zod";
import { requireStaffSession } from "@/lib/auth/server";
import { getStaffLead } from "@/features/leads/data/server";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { getStaffViewing } from "@/features/viewings/data/server";
import { ViewingApiError } from "@/features/viewings/data/request";
import { ViewingDetail } from "@/features/viewings/crm/viewing-detail";
export default async function ViewingDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const copy = await getCrmCopy();
  await requireStaffSession();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const query = await searchParams;
  let viewing;
  try {
    viewing = await getStaffViewing(id);
  } catch (error) {
    if (error instanceof ViewingApiError && error.status === 401)
      redirect({ href: "/login", locale: await getLocale() });
    return (
      <main id="main-content" className="min-w-0 flex-1 p-6">
        <Alert variant="destructive">
          <AlertDescription>
            {error instanceof ViewingApiError &&
            [403, 404].includes(error.status)
              ? copy("This viewing is no longer available to your account.")
              : copy("This viewing could not be loaded.")}{" "}
            <Link href="/crm/viewings" className="underline">
              {copy("Back to viewings")}
            </Link>{" "}
            <Link
              href={`/crm/viewings/${id}`}
              className={buttonVariants({
                variant: "outline",
                className: "ms-4",
              })}
            >
              {copy("Retry")}
            </Link>
          </AlertDescription>
        </Alert>
      </main>
    );
  }
  const lead = await getStaffLead(viewing.lead.id).catch(() => null);
  return (
    <ViewingDetail
      key={id}
      initial={viewing}
      initialLead={lead}
      saved={query.saved === "1"}
    />
  );
}
