import { useCrmCopy } from "@/i18n/crm-copy";
import { getCrmCopy } from "@/i18n/crm-copy-server";
import { notFound } from "next/navigation";
import { redirect } from "@/i18n/navigation";
import { z } from "zod";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { ApiError } from "@/lib/api/transport";
import { requireStaffSession } from "@/lib/auth/server";
import { formatAed } from "./input";
import { ManagerDealDetail } from "./manager-detail";
import {
  BusinessDate,
  CollectionBadge,
  CommissionNotice,
  commissionsPath,
  DealLink,
  DealPanel,
  Facts,
  PaymentBadge,
} from "./presentation";
import { getDealDetail } from "./server";
import type { AgentDeal, DealIntent } from "./types";
import { mutateCommission } from "./actions";

function AgentDealDetail({ deal }: { deal: AgentDeal }) {
  const copy = useCrmCopy();
  const { locale } = copy;
  return (
    <div className="space-y-4">
      {deal.status === "void" && (
        <Badge variant="destructive">{copy("Void")}</Badge>
      )}
      <div className="grid gap-4 xl:grid-cols-2">
        <DealPanel
          title={copy("Deal")}
          actions={<CollectionBadge value={deal.collectionStatus} />}
        >
          <Facts
            items={[
              [
                copy("Purpose"),
                deal.purpose === "sale" ? copy("Sale") : copy("Rental"),
              ],
              [
                copy("Closing date"),
                <BusinessDate key="closing" value={deal.closedOn} />,
              ],
            ]}
          />
        </DealPanel>
        <DealPanel
          title={copy("My commission")}
          actions={<PaymentBadge value={deal.paymentStatus} />}
        >
          <Facts
            items={[
              [
                copy("My entitlement"),
                formatAed(deal.agentEntitlementFils, locale),
              ],
              [copy("Paid to me"), formatAed(deal.paidFils, locale)],
              [
                copy("My outstanding amount"),
                formatAed(deal.agentOutstandingFils, locale),
              ],
              [
                copy("Available to pay"),
                formatAed(deal.eligiblePayoutFils, locale),
              ],
            ]}
          />
          {deal.status === "active" &&
            deal.paymentStatus === "awaiting_collection" && (
              <p className="text-sm text-muted-foreground">
                {copy(
                  "Agent payments become available after the agency has received the full commission.",
                )}
              </p>
            )}
        </DealPanel>
      </div>
      <DealPanel title={copy("My payment history")}>
        {deal.payouts.length ? (
          <ol className="divide-y divide-border">
            {deal.payouts.map((payment) => (
              <li
                key={payment.id}
                className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3 first:pt-0 last:pb-0"
              >
                <span className="font-medium tabular-nums">
                  {formatAed(payment.amountFils, locale)}
                </span>
                <span className="text-sm text-muted-foreground">
                  <BusinessDate value={payment.occurredOn} />
                </span>
                {payment.voidedAt && (
                  <Badge variant="outline">{copy("Void")}</Badge>
                )}
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-sm text-muted-foreground">
            {copy("No agent payments have been recorded.")}
          </p>
        )}
      </DealPanel>
    </div>
  );
}

export async function CommissionDetailPage({ id }: { id: string }) {
  const copy = await getCrmCopy();
  const staff = await requireStaffSession();
  const staffId = staff.id;
  async function saveCommission(intent: DealIntent) {
    "use server";
    return mutateCommission(staffId, intent);
  }
  if (!z.uuid().safeParse(id).success) notFound();
  const manager = staff.role !== "agent";
  let detail;
  let failure;
  let requestId: string | undefined;
  try {
    detail = await getDealDetail(id);
  } catch (error) {
    if (error instanceof ApiError) requestId = error.requestId;
    if (error instanceof ApiError && error.status === 401)
      redirect({ href: "/login", locale: copy.locale });
    if (error instanceof ApiError && [403, 404].includes(error.status))
      failure = copy("This commission record is unavailable to your account.");
    else failure = copy("The commission record could not be loaded.");
  }
  const allowed =
    detail && (manager ? "entries" in detail : "payouts" in detail)
      ? detail
      : undefined;

  return (
    <main
      id="main-content"
      className="min-w-0 flex-1 space-y-4 px-4 py-6 sm:px-8"
    >
      <PageHeader
        title={allowed?.property.title || copy("Commission record")}
        variant="workspace"
        description={
          manager
            ? copy("Deal commission and payment history")
            : copy("My commission and payment history")
        }
        actions={
          <DealLink href={commissionsPath}>
            {manager ? copy("All commissions") : copy("My commissions")}
          </DealLink>
        }
      />
      {allowed ? (
        "entries" in allowed ? (
          <ManagerDealDetail
            key={`${staffId}:${id}`}
            deal={allowed}
            saveCommission={saveCommission}
          />
        ) : (
          <AgentDealDetail deal={allowed} />
        )
      ) : (
        <CommissionNotice
          message={
            failure ||
            copy("This commission record is unavailable to your account.")
          }
          requestId={requestId}
          retry={failure === copy("The commission record could not be loaded.")}
        />
      )}
    </main>
  );
}
