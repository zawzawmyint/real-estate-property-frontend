import { getCrmCopy } from "@/i18n/crm-copy-server";
import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { redirect } from "@/i18n/navigation";
import { z } from "zod";
import { PageHeader } from "@/components/layout/page-header";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ApiError } from "@/lib/api/transport";
import { requireStaffSession } from "@/lib/auth/server";
import { getStaffLead } from "@/features/leads/data/server";
import { getDealByLead, getDealDetail } from "./server";
import {
  CommissionNotice,
  commissionsPath,
  DealLink,
  DealPanel,
} from "./presentation";
import { DealTermsForm } from "./terms-form";
import { mutateCommission } from "./actions";
import type { DealIntent, SaveCommission } from "./types";

type Route =
  | { kind: "create"; leadId?: string | string[] }
  | { kind: "terms" | "replace"; dealId: string };
const titles = {
  create: "Record deal",
  terms: "Edit deal terms",
  replace: "Create corrected deal",
};

export async function CommissionTermsPage({ route }: { route: Route }) {
  const copy = await getCrmCopy();
  const staff = await requireStaffSession();
  const staffId = staff.id;
  async function saveCommission(intent: DealIntent) {
    "use server";
    return mutateCommission(staffId, intent);
  }
  const title = copy(titles[route.kind]);
  const detailPath =
    route.kind === "create"
      ? commissionsPath
      : `${commissionsPath}/${route.dealId}`;
  let content: ReactNode;

  if (staff.role === "agent")
    content = (
      <CommissionNotice
        message={copy("Your account cannot change commission records.")}
      />
    );
  else {
    if (route.kind !== "create" && !z.uuid().safeParse(route.dealId).success)
      notFound();
    try {
      content = await renderTerms(route, staffId, saveCommission);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401)
        redirect({ href: "/login", locale: copy.locale });
      if (error instanceof ApiError && [403, 404].includes(error.status))
        content = (
          <CommissionNotice
            message={copy(
              "This lead or commission record is unavailable to your account.",
            )}
            requestId={error.requestId}
          />
        );
      else {
        content = (
          <CommissionNotice
            message={copy("The current deal details could not be verified.")}
            requestId={error instanceof ApiError ? error.requestId : undefined}
            retry
          />
        );
      }
    }
  }

  return (
    <main
      id="main-content"
      className="min-w-0 flex-1 space-y-4 px-4 py-6 sm:px-8"
    >
      <PageHeader
        title={title}
        variant="workspace"
        description={
          route.kind === "replace"
            ? copy("Correct the terms on a retained void deal.")
            : copy("Confirm the actual closing terms and commission split.")
        }
        actions={
          <DealLink href={detailPath}>
            {route.kind === "create"
              ? copy("Commissions")
              : copy("Back to deal")}
          </DealLink>
        }
      />
      {content}
    </main>
  );
}

async function renderTerms(
  route: Route,
  staffId: string,
  saveCommission: SaveCommission,
) {
  const copy = await getCrmCopy();
  let content: ReactNode;
  if (route.kind === "create") {
    const raw = z.uuid().safeParse(route.leadId);
    if (!raw.success)
      content = (
        <DealPanel title={copy("Choose a Won lead")}>
          <p className="text-sm text-muted-foreground">
            {copy(
              "Open a Won lead and use Record deal to confirm its commission terms.",
            )}
          </p>
          <DealLink href="/crm/leads?stage=won">
            {copy("View Won leads")}
          </DealLink>
        </DealPanel>
      );
    else {
      const [lead, lookup] = await Promise.all([
        getStaffLead(raw.data),
        getDealByLead(raw.data),
      ]);
      const existing = lookup.deal;
      if (existing)
        content = (
          <DealPanel title={copy("A deal is already recorded")}>
            <DealLink href={`${commissionsPath}/${existing.id}`}>
              {copy("View deal")}
            </DealLink>
          </DealPanel>
        );
      else if (lead.stage !== "won")
        content = (
          <DealPanel title={copy("This lead is not Won")}>
            <p className="text-sm text-muted-foreground">
              {copy("A lead must be Won before recording a deal.")}
            </p>
            <DealLink href={`/crm/leads/${lead.id}`}>
              {copy("View lead")}
            </DealLink>
          </DealPanel>
        );
      else
        content = (
          <DealPanel title={lead.name}>
            <DealTermsForm
              key={`${staffId}:${lead.id}`}
              saveCommission={saveCommission}
              mode={{
                kind: "create",
                leadId: lead.id,
                leadVersion: lead.version,
              }}
              property={
                lead.property?.id
                  ? { id: lead.property.id, title: lead.property.title }
                  : undefined
              }
              agent={
                lead.assignedAgent?.available ? lead.assignedAgent : undefined
              }
              purpose={lead.purpose}
            />
          </DealPanel>
        );
    }
  } else {
    const detail = await getDealDetail(route.dealId);
    if (!("entries" in detail))
      content = (
        <CommissionNotice
          message={copy(
            "This commission record is unavailable to your account.",
          )}
        />
      );
    else if (route.kind === "terms") {
      content =
        detail.status === "active" && detail.entries.length === 0 ? (
          <DealPanel title={detail.property.title}>
            <DealTermsForm
              key={`${staffId}:${detail.id}`}
              saveCommission={saveCommission}
              mode={{ kind: "terms", deal: detail }}
              property={detail.property}
              agent={detail.agent}
              purpose={detail.purpose}
            />
          </DealPanel>
        ) : (
          <CommissionNotice
            message={copy(
              "These terms cannot be edited. Review the saved deal and its financial history.",
            )}
          />
        );
    } else if (detail.replacedByDealId) {
      content = (
        <DealPanel title={copy("A corrected deal already exists")}>
          <DealLink href={`${commissionsPath}/${detail.replacedByDealId}`}>
            {copy("View corrected deal")}
          </DealLink>
        </DealPanel>
      );
    } else if (
      detail.status !== "void" ||
      detail.collectedFils ||
      detail.paidFils ||
      detail.currentLeadStage !== "won"
    ) {
      content = (
        <CommissionNotice
          message={copy(
            "A corrected deal requires the latest void record with zero active balances and a Won lead.",
          )}
        />
      );
    } else {
      const [lead, lookup] = await Promise.all([
        getStaffLead(detail.leadId),
        getDealByLead(detail.leadId),
      ]);
      content =
        lead.stage !== "won" ||
        lookup.deal?.id !== detail.id ||
        lookup.deal.status !== "void" ? (
          <CommissionNotice
            message={copy(
              "The source deal or lead changed. Review the latest record before continuing.",
            )}
          />
        ) : (
          <DealPanel title={lead.name}>
            <Alert>
              <AlertDescription>
                {copy(
                  "Confirm the corrected terms for this lead. The original history stays on the void deal. The corrected deal starts with zero receipts and agent payments.",
                )}
              </AlertDescription>
            </Alert>
            <DealTermsForm
              key={`${staffId}:${detail.id}`}
              saveCommission={saveCommission}
              mode={{
                kind: "replace",
                deal: detail,
                leadVersion: lead.version,
              }}
              property={detail.property}
              agent={detail.agent}
              purpose={lead.purpose}
            />
          </DealPanel>
        );
    }
  }
  return content;
}
