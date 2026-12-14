import { getLocale } from "next-intl/server";

import { useCrmCopy } from "@/i18n/crm-copy";
import { getCrmCopy } from "@/i18n/crm-copy-server";
import { redirect } from "@/i18n/navigation";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { getStaffViewings } from "../data/server";
import { weekQuery } from "../data/calendar";
import { ViewingApiError } from "../data/request";
import { ViewingCalendar } from "./calendar";
import { LoadingState } from "@/components/ui/loading-state";
import { RetryViewings } from "./retry-results";
export function ViewingLoading() {
  const copy = useCrmCopy();
  return (
    <LoadingState
      label={copy("Loading viewings…")}
      className="mt-6 rounded-xl border border-border bg-card"
    />
  );
}
export async function ViewingResults({
  date,
  status,
  leadId,
  variant = "default",
}: {
  date: string;
  status: string;
  leadId?: string;
  variant?: "default" | "workspace";
}) {
  const copy = await getCrmCopy();
  let initial;
  try {
    initial = await getStaffViewings(weekQuery(date, status, leadId));
  } catch (error) {
    if (error instanceof ViewingApiError && error.status === 401)
      redirect({ href: "/login", locale: await getLocale() });
    return (
      <Alert variant="destructive" className="mt-6">
        <AlertDescription>
          {error instanceof ViewingApiError && [403, 404].includes(error.status)
            ? copy("These viewings are no longer available to your account.")
            : copy("Viewings could not be loaded.")}{" "}
          <RetryViewings />
        </AlertDescription>
      </Alert>
    );
  }
  return (
    <ViewingCalendar
      variant={variant}
      initial={initial}
      date={date}
      status={status}
      leadId={leadId}
    />
  );
}
