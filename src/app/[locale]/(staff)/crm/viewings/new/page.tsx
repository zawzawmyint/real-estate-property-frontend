import { getLocale } from "next-intl/server";

import { getCrmCopy } from "@/i18n/crm-copy-server";
import { Link } from "@/i18n/navigation";
import { redirect } from "@/i18n/navigation";
import { z } from "zod";
import { requireStaffSession } from "@/lib/auth/server";
import { getStaffLead } from "@/features/leads/data/server";
import { LeadApiError } from "@/features/leads/data/request";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { BookingForm } from "@/features/viewings/crm/booking-form";
import { getStaffProperty } from "@/lib/api/server";
export default async function NewViewingPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const copy = await getCrmCopy();
  await requireStaffSession();
  const query = await searchParams;
  if (!z.uuid().safeParse(query.leadId).success)
    redirect({ href: "/crm/leads", locale: await getLocale() });
  let lead;
  try {
    lead = await getStaffLead(String(query.leadId));
  } catch (error) {
    if (error instanceof LeadApiError && error.status === 401)
      redirect({ href: "/login", locale: await getLocale() });
    return (
      <main id="main-content" className="min-w-0 flex-1 p-6">
        <Alert variant="destructive">
          <AlertDescription>
            {copy("This lead could not be loaded or is no longer available.")}{" "}
            <Link className="underline" href="/crm/leads">
              {copy("Back to leads")}
            </Link>
          </AlertDescription>
        </Alert>
      </main>
    );
  }
  const property = lead.property?.id
    ? await getStaffProperty(lead.property.id).catch(() => null)
    : null;
  const bookable =
    property?.publishingState === "published" &&
    property.availability === "available"
      ? { id: property.id, title: property.title, titleAr: property.titleAr }
      : null;
  return <BookingForm initialLead={lead} initialProperty={bookable} />;
}
