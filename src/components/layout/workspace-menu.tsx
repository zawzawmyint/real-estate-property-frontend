"use client";

import { useTranslations } from "next-intl";
import { NavigationDrawer } from "@/components/layout/navigation-drawer";
import { WorkspaceSidebar } from "@/components/layout/workspace-sidebar";
import { Brand } from "@/components/layout/brand";
import type { ReactNode } from "react";

export function WorkspaceMenu({
  account,
  auditAccess,
  agent,
}: {
  account: ReactNode;
  auditAccess: boolean;
  agent?: boolean;
}) {
  const t = useTranslations("common");
  return (
    <NavigationDrawer
      title={t("agencyWorkspace")}
      desktopQuery="(min-width: 1024px)"
      heading={<Brand />}
    >
      <WorkspaceSidebar
        account={account}
        auditAccess={auditAccess}
        agent={agent}
      />
    </NavigationDrawer>
  );
}
