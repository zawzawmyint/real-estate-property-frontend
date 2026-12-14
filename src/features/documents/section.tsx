import { getTranslations } from "next-intl/server";
import { LeadSection } from "@/features/leads/crm/lead-form-fields";
import type { Scope } from "./model";
import { Documents } from "./documents";
import { documentsEnabled, readDocuments } from "./server";

export async function DocumentLoading() {
  const t = await getTranslations("portal.documents");
  return <p role="status">{t("loading")}</p>;
}
export async function DocumentSection({
  scope,
  enquiry,
  dealId,
}: {
  scope: Scope;
  enquiry?: string;
  dealId?: string;
}) {
  if (!(await documentsEnabled())) return null;
  const t = await getTranslations("portal.documents");
  const initial = await readDocuments(scope);
  const content = (
    <Documents
      key={scope.actorId + ":" + scope.leadId}
      initial={initial}
      scope={scope}
      enquiry={enquiry}
      dealId={dealId}
    />
  );
  return scope.leadId ? (
    <LeadSection title={t("staffTitle")}>{content}</LeadSection>
  ) : (
    content
  );
}
