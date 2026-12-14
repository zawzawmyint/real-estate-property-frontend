import { getLocale } from "next-intl/server";

import { getCrmCopy } from "@/i18n/crm-copy-server";
import { Link } from "@/i18n/navigation";
import { notFound } from "next/navigation";
import { redirect } from "@/i18n/navigation";
import { z } from "zod";
import { requireStaffSession } from "@/lib/auth/server";
import { getStaffTask } from "@/features/tasks/data/server";
import { getStaffLead } from "@/features/leads/data/server";
import { taskReadRecovery } from "@/features/tasks/data/request";
import { TaskDetail } from "@/features/tasks/crm/task-detail";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { RetryTasks } from "@/features/tasks/crm/retry-results";

export default async function TaskPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const copy = await getCrmCopy();
  await requireStaffSession();
  const { id } = await params;

  if (!z.uuid().safeParse(id).success) notFound();

  let initial, lead;
  try {
    initial = await getStaffTask(id);
    lead = await getStaffLead(initial.task.lead.id);
  } catch (error) {
    const recovery = taskReadRecovery(error);
    if (recovery === "login")
      redirect({ href: "/login", locale: await getLocale() });
    return (
      <main id="main-content" className="min-w-0 flex-1 px-4 py-8 sm:px-8">
        <Alert variant="destructive">
          <AlertDescription>
            {recovery === "inaccessible"
              ? copy("This task is no longer available to your account.")
              : copy("This task could not be loaded.")}{" "}
            <Link href="/crm/tasks" className="underline">
              {copy("Back to tasks")}
            </Link>
            {recovery === "retry" && <RetryTasks />}
          </AlertDescription>
        </Alert>
      </main>
    );
  }
  return <TaskDetail key={id} initial={initial} initialLead={lead} />;
}
