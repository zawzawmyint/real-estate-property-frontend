import type {
  components,
  operations,
} from "@/lib/api/generated/deal-commissions";

type Schemas = components["schemas"];
export type DealFilters = NonNullable<
  operations["listDeals"]["parameters"]["query"]
>;
export type ManagerDeal = Schemas["ManagerDealDetail"];
export type AgentDeal = Schemas["AgentDealDetail"];
export type DealDetail = ManagerDeal | AgentDeal;
export type DealList = Schemas["ManagerDealList"] | Schemas["AgentDealList"];
export type DealListItem =
  Schemas["ManagerDealListItem"] | Schemas["AgentDealListItem"];
export type DealByLead = Schemas["DealByLead"];
export type DealReceipt =
  Schemas["DealMutationReceipt"] | Schemas["DealReplacementReceipt"];
export type DealEntry = Schemas["ManagerCommissionEntry"];
export type DealIntent =
  | { kind: "create"; payload: Schemas["CreateDealInput"] }
  | { kind: "terms"; dealId: string; payload: Schemas["UpdateDealTermsInput"] }
  | {
      kind: "receipt";
      dealId: string;
      payload: Schemas["RecordCommissionEntryInput"];
    }
  | {
      kind: "payout";
      dealId: string;
      payload: Schemas["RecordCommissionEntryInput"];
    }
  | {
      kind: "voidEntry";
      dealId: string;
      entryId: string;
      payload: Schemas["VoidCommissionInput"];
    }
  | {
      kind: "voidDeal";
      dealId: string;
      payload: Schemas["VoidCommissionInput"];
    }
  | { kind: "replace"; dealId: string; payload: Schemas["ReplaceDealInput"] };

export type DealActionError = {
  code: string;
  message: string;
  requestId?: string;
  status?: number;
  uncertain?: boolean;
};
export type DealResult =
  { ok: true; data: DealReceipt } | { ok: false; error: DealActionError };
export type SaveCommission = (intent: DealIntent) => Promise<DealResult>;
