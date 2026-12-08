/** Generated from docs/contracts/deal-commissions.openapi.yaml. Do not edit. */
export interface paths {
  "/api/v1/staff/deals": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * List staff deal commissions
     * @description Agents receive only their own redacted deals. Summaries cover all matching rows and use decimal strings.
     */
    get: operations["listDeals"];
    put?: never;
    /**
     * Create a deal from a Won lead
     * @description Admin or Manager only. Require trusted Origin and JSON. Authorized idempotent replays return the original successful response.
     */
    post: operations["createDeal"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/staff/deals/by-lead/{leadId}": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * Find the latest deal for a lead
     * @description Admin or Manager only. Existing leads may have no deal.
     */
    get: operations["getDealByLead"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/staff/deals/{id}": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * Read a staff deal commission
     * @description Agents receive only their own redacted detail.
     */
    get: operations["getDeal"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    /**
     * Update terms before the first financial entry
     * @description Admin or Manager only. Require trusted Origin and JSON. Authorized idempotent replays return the original successful response.
     */
    patch: operations["updateDealTerms"];
    trace?: never;
  };
  "/api/v1/staff/deals/{id}/receipts": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * Record an agency commission receipt
     * @description Admin or Manager only. Require trusted Origin and JSON. Authorized idempotent replays return the original successful response.
     */
    post: operations["recordDealReceipt"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/staff/deals/{id}/payouts": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * Record an agent payout after full collection
     * @description Admin or Manager only. Require trusted Origin and JSON. Authorized idempotent replays return the original successful response.
     */
    post: operations["recordDealPayout"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/staff/deals/{id}/entries/{entryId}/void": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * Void an incorrect financial entry
     * @description Admin or Manager only. Require trusted Origin and JSON. Authorized idempotent replays return the original successful response.
     */
    post: operations["voidDealEntry"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/staff/deals/{id}/void": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * Void a deal with zero active balances
     * @description Admin or Manager only. Require trusted Origin and JSON. Authorized idempotent replays return the original successful response.
     */
    post: operations["voidDeal"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/staff/deals/{id}/replacement": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * Replace the latest void deal
     * @description Admin or Manager only. Require trusted Origin and JSON. Authorized idempotent replays return the original successful response.
     */
    post: operations["replaceDeal"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
}
export type webhooks = Record<string, never>;
export interface components {
  schemas: {
    ManagerDealListItem: {
      /** Format: uuid */
      id: string;
      version: number;
      /** @enum {string} */
      status: "active" | "void";
      property: {
        /** Format: uuid */
        id: string;
        title: string;
      };
      /** @enum {string} */
      purpose: "sale" | "rent";
      /** @enum {string} */
      currency: "AED";
      /** Format: date */
      closedOn: string;
      agentEntitlementFils: number;
      paidFils: number;
      agentOutstandingFils: number;
      eligiblePayoutFils: number;
      /** @enum {string} */
      collectionStatus:
        "not_received" | "partially_received" | "fully_received";
      /** @enum {string} */
      paymentStatus:
        | "awaiting_collection"
        | "ready_to_pay"
        | "partially_paid"
        | "fully_paid";
      /** Format: uuid */
      leadId: string;
      leadLabel: string;
      agent: {
        id: string;
        name: string;
      };
      dealValueFils: number;
      agentShareBps: number;
      commissionFils: number;
      collectedFils: number;
      collectionOutstandingFils: number;
      agencyRetainedFils: number;
      voidedAt: string | null;
    };
    AgentDealListItem: {
      /** Format: uuid */
      id: string;
      version: number;
      /** @enum {string} */
      status: "active" | "void";
      property: {
        /** Format: uuid */
        id: string;
        title: string;
      };
      /** @enum {string} */
      purpose: "sale" | "rent";
      /** @enum {string} */
      currency: "AED";
      /** Format: date */
      closedOn: string;
      agentEntitlementFils: number;
      paidFils: number;
      agentOutstandingFils: number;
      eligiblePayoutFils: number;
      /** @enum {string} */
      collectionStatus:
        "not_received" | "partially_received" | "fully_received";
      /** @enum {string} */
      paymentStatus:
        | "awaiting_collection"
        | "ready_to_pay"
        | "partially_paid"
        | "fully_paid";
    };
    ManagerDealDetail: {
      /** Format: uuid */
      id: string;
      version: number;
      /** @enum {string} */
      status: "active" | "void";
      property: {
        /** Format: uuid */
        id: string;
        title: string;
      };
      /** @enum {string} */
      purpose: "sale" | "rent";
      /** @enum {string} */
      currency: "AED";
      /** Format: date */
      closedOn: string;
      agentEntitlementFils: number;
      paidFils: number;
      agentOutstandingFils: number;
      eligiblePayoutFils: number;
      /** @enum {string} */
      collectionStatus:
        "not_received" | "partially_received" | "fully_received";
      /** @enum {string} */
      paymentStatus:
        | "awaiting_collection"
        | "ready_to_pay"
        | "partially_paid"
        | "fully_paid";
      /** Format: uuid */
      leadId: string;
      leadLabel: string;
      agent: {
        id: string;
        name: string;
      };
      dealValueFils: number;
      agentShareBps: number;
      commissionFils: number;
      collectedFils: number;
      collectionOutstandingFils: number;
      agencyRetainedFils: number;
      voidedAt: string | null;
      /** @enum {string} */
      currentLeadStage:
        "new" | "contacted" | "viewing_scheduled" | "offer" | "won" | "lost";
      voidReason: string | null;
      replacesDealId: string | null;
      replacedByDealId: string | null;
      replacementReason: string | null;
      /** Format: date-time */
      createdAt: string;
      /** Format: date-time */
      updatedAt: string;
      entries: components["schemas"]["ManagerCommissionEntry"][];
    };
    AgentDealDetail: {
      /** Format: uuid */
      id: string;
      version: number;
      /** @enum {string} */
      status: "active" | "void";
      property: {
        /** Format: uuid */
        id: string;
        title: string;
      };
      /** @enum {string} */
      purpose: "sale" | "rent";
      /** @enum {string} */
      currency: "AED";
      /** Format: date */
      closedOn: string;
      agentEntitlementFils: number;
      paidFils: number;
      agentOutstandingFils: number;
      eligiblePayoutFils: number;
      /** @enum {string} */
      collectionStatus:
        "not_received" | "partially_received" | "fully_received";
      /** @enum {string} */
      paymentStatus:
        | "awaiting_collection"
        | "ready_to_pay"
        | "partially_paid"
        | "fully_paid";
      payouts: components["schemas"]["AgentCommissionPayout"][];
    };
    ManagerCommissionEntry: {
      /** Format: uuid */
      id: string;
      amountFils: number;
      /** Format: date */
      occurredOn: string;
      voidedAt: string | null;
      /** @enum {string} */
      kind: "receipt" | "payout";
      reference: string | null;
      note: string | null;
      /** Format: date-time */
      createdAt: string;
      createdBy: {
        id: string;
        name: string;
      };
      voidedBy: {
        id: string;
        name: string;
      } | null;
      voidReason: string | null;
    };
    AgentCommissionPayout: {
      /** Format: uuid */
      id: string;
      amountFils: number;
      /** Format: date */
      occurredOn: string;
      voidedAt: string | null;
    };
    ManagerDealSummary: {
      commissionFils: string;
      collectedFils: string;
      collectionOutstandingFils: string;
      agencyRetainedFils: string;
      agentEntitlementFils: string;
      paidFils: string;
      agentOutstandingFils: string;
      eligiblePayoutFils: string;
    };
    AgentDealSummary: {
      agentEntitlementFils: string;
      paidFils: string;
      agentOutstandingFils: string;
      eligiblePayoutFils: string;
    };
    ManagerDealList: {
      items: components["schemas"]["ManagerDealListItem"][];
      total: number;
      page: number;
      pageSize: number;
      summary: components["schemas"]["ManagerDealSummary"];
    };
    AgentDealList: {
      items: components["schemas"]["AgentDealListItem"][];
      total: number;
      page: number;
      pageSize: number;
      summary: components["schemas"]["AgentDealSummary"];
    };
    DealByLead: {
      deal: {
        /** Format: uuid */
        id: string;
        /** @enum {string} */
        status: "active" | "void";
        version: number;
      } | null;
    };
    DealMutationReceipt: {
      /** Format: uuid */
      dealId: string;
      version: number;
      /** Format: uuid */
      entryId?: string;
    };
    DealReplacementReceipt: {
      /** Format: uuid */
      dealId: string;
      version: number;
      /** Format: uuid */
      replacesDealId: string;
      sourceVersion: number;
    };
    CreateDealInput: {
      /** Format: uuid */
      submissionId: string;
      /** Format: uuid */
      leadId: string;
      expectedLeadVersion: number;
      /** Format: uuid */
      propertyId: string;
      agentId: string;
      /** @enum {string} */
      purpose: "sale" | "rent";
      dealValueFils: number;
      /** Format: date */
      closedOn: string;
      commissionFils: number;
      agentShareBps: number;
    };
    UpdateDealTermsInput: {
      /** Format: uuid */
      submissionId: string;
      expectedVersion: number;
      /** Format: uuid */
      propertyId: string;
      agentId: string;
      /** @enum {string} */
      purpose: "sale" | "rent";
      dealValueFils: number;
      /** Format: date */
      closedOn: string;
      commissionFils: number;
      agentShareBps: number;
    };
    RecordCommissionEntryInput: {
      /** Format: uuid */
      submissionId: string;
      expectedVersion: number;
      amountFils: number;
      /** Format: date */
      occurredOn: string;
      reference?: string;
      note?: string;
    };
    VoidCommissionInput: {
      /** Format: uuid */
      submissionId: string;
      expectedVersion: number;
      reason: string;
    };
    ReplaceDealInput: {
      /** Format: uuid */
      submissionId: string;
      expectedVersion: number;
      expectedLeadVersion: number;
      reason: string;
      /** Format: uuid */
      propertyId: string;
      agentId: string;
      /** @enum {string} */
      purpose: "sale" | "rent";
      dealValueFils: number;
      /** Format: date */
      closedOn: string;
      commissionFils: number;
      agentShareBps: number;
    };
    Error: {
      error: {
        code: string;
        message: string;
        requestId: string;
      };
    };
  };
  responses: {
    /** @description Safe request error */
    Error: {
      headers: {
        [name: string]: unknown;
      };
      content: {
        "application/json": components["schemas"]["Error"];
      };
    };
  };
  parameters: never;
  requestBodies: never;
  headers: never;
  pathItems: never;
}
export type $defs = Record<string, never>;
export interface operations {
  listDeals: {
    parameters: {
      query?: {
        page?: number;
        pageSize?: number;
        status?: "active" | "void";
        collectionStatus?:
          "not_received" | "partially_received" | "fully_received";
        paymentStatus?:
          | "awaiting_collection"
          | "ready_to_pay"
          | "partially_paid"
          | "fully_paid";
        closedFrom?: string;
        closedTo?: string;
        agentId?: string;
      };
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful response */
      200: {
        headers: {
          "Cache-Control"?: "no-store";
          [name: string]: unknown;
        };
        content: {
          "application/json":
            | components["schemas"]["ManagerDealList"]
            | components["schemas"]["AgentDealList"];
        };
      };
      400: components["responses"]["Error"];
      401: components["responses"]["Error"];
      403: components["responses"]["Error"];
      404: components["responses"]["Error"];
    };
  };
  createDeal: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["CreateDealInput"];
      };
    };
    responses: {
      /** @description Successful response */
      201: {
        headers: {
          "Cache-Control"?: "no-store";
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["DealMutationReceipt"];
        };
      };
      400: components["responses"]["Error"];
      401: components["responses"]["Error"];
      403: components["responses"]["Error"];
      404: components["responses"]["Error"];
      409: components["responses"]["Error"];
      413: components["responses"]["Error"];
      415: components["responses"]["Error"];
    };
  };
  getDealByLead: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        leadId: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful response */
      200: {
        headers: {
          "Cache-Control"?: "no-store";
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["DealByLead"];
        };
      };
      400: components["responses"]["Error"];
      401: components["responses"]["Error"];
      403: components["responses"]["Error"];
      404: components["responses"]["Error"];
    };
  };
  getDeal: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful response */
      200: {
        headers: {
          "Cache-Control"?: "no-store";
          [name: string]: unknown;
        };
        content: {
          "application/json":
            | components["schemas"]["ManagerDealDetail"]
            | components["schemas"]["AgentDealDetail"];
        };
      };
      400: components["responses"]["Error"];
      401: components["responses"]["Error"];
      403: components["responses"]["Error"];
      404: components["responses"]["Error"];
    };
  };
  updateDealTerms: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["UpdateDealTermsInput"];
      };
    };
    responses: {
      /** @description Successful response */
      200: {
        headers: {
          "Cache-Control"?: "no-store";
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["DealMutationReceipt"];
        };
      };
      400: components["responses"]["Error"];
      401: components["responses"]["Error"];
      403: components["responses"]["Error"];
      404: components["responses"]["Error"];
      409: components["responses"]["Error"];
      413: components["responses"]["Error"];
      415: components["responses"]["Error"];
    };
  };
  recordDealReceipt: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["RecordCommissionEntryInput"];
      };
    };
    responses: {
      /** @description Successful response */
      201: {
        headers: {
          "Cache-Control"?: "no-store";
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["DealMutationReceipt"];
        };
      };
      400: components["responses"]["Error"];
      401: components["responses"]["Error"];
      403: components["responses"]["Error"];
      404: components["responses"]["Error"];
      409: components["responses"]["Error"];
      413: components["responses"]["Error"];
      415: components["responses"]["Error"];
    };
  };
  recordDealPayout: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["RecordCommissionEntryInput"];
      };
    };
    responses: {
      /** @description Successful response */
      201: {
        headers: {
          "Cache-Control"?: "no-store";
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["DealMutationReceipt"];
        };
      };
      400: components["responses"]["Error"];
      401: components["responses"]["Error"];
      403: components["responses"]["Error"];
      404: components["responses"]["Error"];
      409: components["responses"]["Error"];
      413: components["responses"]["Error"];
      415: components["responses"]["Error"];
    };
  };
  voidDealEntry: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id: string;
        entryId: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["VoidCommissionInput"];
      };
    };
    responses: {
      /** @description Successful response */
      200: {
        headers: {
          "Cache-Control"?: "no-store";
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["DealMutationReceipt"];
        };
      };
      400: components["responses"]["Error"];
      401: components["responses"]["Error"];
      403: components["responses"]["Error"];
      404: components["responses"]["Error"];
      409: components["responses"]["Error"];
      413: components["responses"]["Error"];
      415: components["responses"]["Error"];
    };
  };
  voidDeal: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["VoidCommissionInput"];
      };
    };
    responses: {
      /** @description Successful response */
      200: {
        headers: {
          "Cache-Control"?: "no-store";
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["DealMutationReceipt"];
        };
      };
      400: components["responses"]["Error"];
      401: components["responses"]["Error"];
      403: components["responses"]["Error"];
      404: components["responses"]["Error"];
      409: components["responses"]["Error"];
      413: components["responses"]["Error"];
      415: components["responses"]["Error"];
    };
  };
  replaceDeal: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["ReplaceDealInput"];
      };
    };
    responses: {
      /** @description Successful response */
      201: {
        headers: {
          "Cache-Control"?: "no-store";
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["DealReplacementReceipt"];
        };
      };
      400: components["responses"]["Error"];
      401: components["responses"]["Error"];
      403: components["responses"]["Error"];
      404: components["responses"]["Error"];
      409: components["responses"]["Error"];
      413: components["responses"]["Error"];
      415: components["responses"]["Error"];
    };
  };
}
