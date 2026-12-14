"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { Icon } from "@/components/ui/icon";

const destinations = [
  ["/crm", "overview", "overview"],
  ["/crm/properties", "properties", "properties"],
  ["/crm/leads", "leads", "leads"],
  ["/crm/viewings", "viewings", "calendar"],
  ["/crm/tasks", "tasks", "tasks"],
  ["/crm/commissions", "commissions", "commissions"],
  ["/crm/reports/agents", "reports", "overview"],
  ["/crm/activity-log", "activity", "tasks"],
] as const;

export function WorkspaceNavigation({
  showLabels = false,
  auditAccess = false,
  agent = false,
}: {
  showLabels?: boolean;
  auditAccess?: boolean;
  agent?: boolean;
}) {
  const t = useTranslations("common");
  const pathname = usePathname();

  return (
    <nav
      aria-label={t("workspaceNav")}
      className={cn("flex gap-2", showLabels ? "flex-col" : "lg:flex-col")}
    >
      {destinations.map(([href, defaultLabel, icon]) => {
        if (href === "/crm/activity-log" && !auditAccess) return null;
        const label =
          agent && href === "/crm/commissions"
            ? t("myCommissions")
            : t(defaultLabel);
        const active =
          href === "/crm"
            ? pathname === href
            : pathname === href || pathname.startsWith(`${href}/`);

        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            aria-label={label}
            title={label}
            className={cn(
              "relative flex min-h-11 items-center rounded-lg text-sm font-medium transition-colors before:absolute before:inset-y-3 before:start-0 before:w-[3px] before:rounded-full",
              showLabels ? "gap-3 px-4 py-3" : "size-11 justify-center",
              active
                ? "bg-muted text-primary before:bg-primary"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            <Icon name={icon} />
            {showLabels && <span>{label}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
