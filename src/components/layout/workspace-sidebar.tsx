import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { WorkspaceNavigation } from "@/components/layout/workspace-navigation";
import { Icon } from "@/components/ui/icon";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function WorkspaceSidebar({
  compact = false,
  auditAccess,
  agent,
  account,
}: {
  compact?: boolean;
  auditAccess: boolean;
  agent?: boolean;
  account: ReactNode;
}) {
  const t = useTranslations("common");
  return (
    <div
      className={cn(
        "flex min-h-0 flex-1 flex-col gap-8 overflow-y-auto",
        compact && "items-center",
      )}
    >
      <div className="flex-1">
        <p className="sr-only">{t("workspace")}</p>
        <WorkspaceNavigation
          showLabels={!compact}
          auditAccess={auditAccess}
          agent={agent}
        />
      </div>
      <div
        className={cn(
          "space-y-4 border-t border-border pt-4",
          compact && "flex flex-col items-center",
        )}
      >
        <Link
          href="/"
          aria-label={t("viewWebsite")}
          title={t("viewWebsite")}
          className={cn(
            "flex min-h-11 items-center rounded-lg text-sm text-muted-foreground hover:bg-muted hover:text-primary",
            compact ? "size-11 justify-center" : "gap-3 px-4",
          )}
        >
          <Icon name="external" />
          {!compact && <span>{t("viewWebsite")}</span>}
        </Link>
        <div className="min-w-0">{account}</div>
      </div>
    </div>
  );
}
