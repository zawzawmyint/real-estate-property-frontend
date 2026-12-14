import { getLocale } from "next-intl/server";

import { getCrmCopy } from "@/i18n/crm-copy-server";
import { redirect } from "@/i18n/navigation";
import { Link } from "@/i18n/navigation";
import { getStaffLeads } from "../data/server";
import { LeadApiError } from "../data/request";
import { leadQuery, leadsHref, type LeadFilters } from "../data/filters";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { LeadList } from "./lead-list";
export async function LeadResults({
  filters,
  manager,
}: {
  filters: LeadFilters;
  manager: boolean;
}) {
  const copy = await getCrmCopy();
  let result;
  try {
    result = await getStaffLeads(leadQuery(filters));
  } catch (error) {
    if (error instanceof LeadApiError && error.status === 401)
      redirect({ href: "/login", locale: await getLocale() });
    return (
      <Alert variant="destructive">
        <AlertDescription>
          {copy("Leads could not be loaded.")}{" "}
          <Link href={leadsHref(filters)} className="underline">
            {copy("Retry with these filters")}
          </Link>
        </AlertDescription>
      </Alert>
    );
  }
  return <LeadList result={result} filters={filters} manager={manager} />;
}
