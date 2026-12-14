import { getLocale } from "next-intl/server";

import { useCrmCopy } from "@/i18n/crm-copy";
import { getCrmCopy } from "@/i18n/crm-copy-server";
import { Link } from "@/i18n/navigation";
import { redirect } from "@/i18n/navigation";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { LoadingState } from "@/components/ui/loading-state";
import { getStaffTasks } from "../data/server";
import { taskApiQuery, type TaskFilters } from "../data/filters";
import { taskReadRecovery } from "../data/request";
import { TaskList } from "./task-list";
import { RetryTasks } from "./retry-results";

export function TaskLoading() {
  const copy = useCrmCopy();
  return (
    <LoadingState
      label={copy("Loading tasks…")}
      className="mt-5 rounded-xl border border-border bg-card"
    />
  );
}
export async function TaskResults({
  filters,
  leadId,
}: {
  filters: TaskFilters;
  leadId?: string;
}) {
  const copy = await getCrmCopy();
  let initial;
  try {
    initial = await getStaffTasks(taskApiQuery(filters, leadId));
  } catch (error) {
    const recovery = taskReadRecovery(error);
    if (recovery === "login")
      redirect({ href: "/login", locale: await getLocale() });
    return (
      <Alert variant="destructive" className="mt-5">
        <AlertDescription>
          {recovery === "inaccessible"
            ? copy("These tasks are no longer available to your account.")
            : copy("Tasks could not be loaded.")}{" "}
          {recovery === "retry" ? (
            <RetryTasks />
          ) : (
            <Link href="/crm/tasks" className="underline">
              {copy("Back to tasks")}
            </Link>
          )}
        </AlertDescription>
      </Alert>
    );
  }
  return <TaskList initial={initial} filters={filters} leadId={leadId} />;
}
