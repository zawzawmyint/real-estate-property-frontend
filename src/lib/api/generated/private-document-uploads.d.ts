/** Generated from docs/contracts/private-document-uploads.openapi.yaml. Do not edit. */
export interface paths {
  "/api/v1/public/documents": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Read whether private documents are enabled */
    get: operations["getDocumentsAvailability"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/client/documents/library": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * List personal documents
     * @description Requires a live verified client session and current resource authorization. Returns newest items first with an opaque ID tie-break.
     */
    get: operations["listPersonalDocuments"];
    put?: never;
    /**
     * Create a personal document
     * @description Requires a live verified client session and current resource authorization. Requires an Idempotency-Key UUID and trusted application Origin. Upload parts are bounded, validated and scanned as a batch.
     */
    post: operations["uploadPersonalDocument"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/client/documents/requests": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * List document requests on linked enquiries
     * @description Requires a live verified client session and current resource authorization. Returns newest items first with an opaque ID tie-break.
     */
    get: operations["listClientDocumentRequests"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/client/documents/shared": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * List records explicitly shared with the client
     * @description Requires a live verified client session and current resource authorization. Returns newest items first with an opaque ID tie-break.
     */
    get: operations["listSharedDocumentRecords"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/staff/leads/{leadId}/documents/requests": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * List document requests on a lead
     * @description Requires live staff authorization for the lead and applicable deal access. Returns newest items first with an opaque ID tie-break.
     */
    get: operations["listStaffDocumentRequests"];
    put?: never;
    /**
     * Create a batch of document requests
     * @description Requires live staff authorization for the lead and applicable deal access. Requires an Idempotency-Key UUID and trusted application Origin.
     */
    post: operations["createStaffDocumentRequests"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/staff/leads/{leadId}/documents/records": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * List transaction records on a lead
     * @description Requires live staff authorization for the lead and applicable deal access. Returns newest items first with an opaque ID tie-break.
     */
    get: operations["listStaffDocumentRecords"];
    put?: never;
    /**
     * Upload a private transaction record
     * @description Requires live staff authorization for the lead and applicable deal access. Requires an Idempotency-Key UUID and trusted application Origin. Upload parts are bounded, validated and scanned as a batch.
     */
    post: operations["uploadStaffDocumentRecord"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/client/documents/library/{documentId}/files/{fileId}": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * Read an authorized private file
     * @description Requires a live verified client session and current resource authorization. An original is sent as an attachment. Preview mode returns a normalized PNG for images. PDFs require download. Access is checked on each request before release; file handles are scoped to their containing resource.
     */
    get: operations["readPersonalDocumentFile"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/client/documents/requests/{requestId}/files/{fileId}": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * Read an authorized private file
     * @description Requires a live verified client session and current resource authorization. An original is sent as an attachment. Preview mode returns a normalized PNG for images. PDFs require download. Access is checked on each request before release; file handles are scoped to their containing resource.
     */
    get: operations["readClientDocumentRequestFile"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/client/documents/shared/{shareId}/files/{fileId}": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * Read an authorized private file
     * @description Requires a live verified client session and current resource authorization. An original is sent as an attachment. Preview mode returns a normalized PNG for images. PDFs require download. Access is checked on each request before release; file handles are scoped to their containing resource.
     */
    get: operations["readSharedDocumentFile"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/staff/leads/{leadId}/documents/requests/{requestId}/files/{fileId}": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * Read an authorized private file
     * @description Requires live staff authorization for the lead and applicable deal access. An original is sent as an attachment. Preview mode returns a normalized PNG for images. PDFs require download. Access is checked on each request before release; file handles are scoped to their containing resource.
     */
    get: operations["readStaffDocumentRequestFile"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/staff/leads/{leadId}/documents/records/{documentId}/files/{fileId}": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * Read an authorized private file
     * @description Requires live staff authorization for the lead and applicable deal access. An original is sent as an attachment. Preview mode returns a normalized PNG for images. PDFs require download. Access is checked on each request before release; file handles are scoped to their containing resource.
     */
    get: operations["readStaffDocumentRecordFile"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/client/documents/library/{documentId}/versions": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * Create a new personal document version
     * @description Requires a live verified client session and current resource authorization. Requires an Idempotency-Key UUID and trusted application Origin. Upload parts are bounded, validated and scanned as a batch. Earlier grants remain pinned to their specific version.
     */
    post: operations["replacePersonalDocument"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/client/documents/requests/{requestId}/submit": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * Submit files or explicitly select a personal version
     * @description Requires a live verified client session and current resource authorization. Requires an Idempotency-Key UUID and trusted application Origin. Upload parts are bounded, validated and scanned as a batch.
     */
    post: operations["submitClientDocumentRequest"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/client/documents/grants/{grantId}": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    post?: never;
    /**
     * Revoke one personal grant
     * @description Requires a live verified client session and current resource authorization. Requires an Idempotency-Key UUID and trusted application Origin.
     */
    delete: operations["revokePersonalDocumentGrant"];
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/staff/leads/{leadId}/documents/requests/{requestId}/submission": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * Upload a staff-attributed request submission
     * @description Requires live staff authorization for the lead and applicable deal access. Requires an Idempotency-Key UUID and trusted application Origin. Upload parts are bounded, validated and scanned as a batch.
     */
    post: operations["submitStaffDocumentRequest"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/staff/leads/{leadId}/documents/requests/{requestId}/review": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * Verify or reject the current submission
     * @description Requires live staff authorization for the lead and applicable deal access. Requires an Idempotency-Key UUID and trusted application Origin.
     */
    post: operations["reviewStaffDocumentRequest"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/staff/leads/{leadId}/documents/requests/{requestId}/cancel": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * Cancel an unfinished document request
     * @description Requires live staff authorization for the lead and applicable deal access. Requires an Idempotency-Key UUID and trusted application Origin.
     */
    post: operations["cancelStaffDocumentRequest"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/staff/leads/{leadId}/documents/requests/{requestId}/remind": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * Send an eligible document reminder
     * @description Requires live staff authorization for the lead and applicable deal access. Requires an Idempotency-Key UUID and trusted application Origin.
     */
    post: operations["remindStaffDocumentRequest"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/staff/leads/{leadId}/documents/records/{documentId}/versions": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * Create a new transaction record version
     * @description Requires live staff authorization for the lead and applicable deal access. Requires an Idempotency-Key UUID and trusted application Origin. Upload parts are bounded, validated and scanned as a batch.
     */
    post: operations["replaceStaffDocumentRecord"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/staff/leads/{leadId}/documents/records/{documentId}/shares": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * Explicitly share a pinned transaction version
     * @description Requires live staff authorization for the lead and applicable deal access. Requires an Idempotency-Key UUID and trusted application Origin.
     */
    post: operations["shareStaffDocumentRecord"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/staff/leads/{leadId}/documents/shares/{shareId}": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    post?: never;
    /**
     * Withdraw one outbound document share
     * @description Requires live staff authorization for the lead and applicable deal access. Requires an Idempotency-Key UUID and trusted application Origin.
     */
    delete: operations["withdrawStaffDocumentShare"];
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
}
export type webhooks = Record<string, never>;
export interface components {
  schemas: {
    DocumentsAvailability: {
      enabled: boolean;
    };
    DocumentFile: {
      /** Format: uuid */
      fileId: string;
      displayName: string;
      /** @enum {string} */
      mediaType: "application/pdf" | "image/jpeg" | "image/png";
      bytes: number;
    };
    DocumentVersion: {
      /** Format: uuid */
      documentId: string;
      /** Format: uuid */
      versionId: string;
      /** @enum {string} */
      type:
        | "emirates_id"
        | "passport"
        | "residence_visa"
        | "salary_certificate"
        | "bank_statement"
        | "contract"
        | "receipt"
        | "other";
      label: string | null;
      /** Format: date-time */
      createdAt: string;
      /** @enum {string} */
      uploaderRole: "client" | "admin" | "manager" | "agent";
      files: components["schemas"]["DocumentFile"][];
    };
    StaffPersonalSubmission: {
      /** Format: uuid */
      submissionId: string;
      /** @enum {string} */
      type:
        | "emirates_id"
        | "passport"
        | "residence_visa"
        | "salary_certificate"
        | "bank_statement"
        | "contract"
        | "receipt"
        | "other";
      label: string | null;
      /** Format: date-time */
      createdAt: string;
      /** @enum {string} */
      uploaderRole: "client" | "admin" | "manager" | "agent";
      files: components["schemas"]["DocumentFile"][];
    };
    ClientDocumentRequest: {
      /** Format: uuid */
      id: string;
      /** @enum {string} */
      type:
        | "emirates_id"
        | "passport"
        | "residence_visa"
        | "salary_certificate"
        | "bank_statement"
        | "contract"
        | "receipt"
        | "other";
      label: string | null;
      /** @enum {string} */
      status:
        | "awaiting_upload"
        | "pending_review"
        | "verified"
        | "rejected"
        | "cancelled";
      revision: number;
      dueDate: string | null;
      message: string | null;
      rejectionReason: string | null;
      overdue: boolean;
      reviewedAt: string | null;
      allowedActions: (
        "submit" | "remind" | "review" | "cancel" | "download"
      )[];
      enquiryLabel: string;
      agentDisplayName: string | null;
      submission: components["schemas"]["DocumentVersion"] | null;
    };
    StaffDocumentRequest: {
      /** Format: uuid */
      id: string;
      /** @enum {string} */
      type:
        | "emirates_id"
        | "passport"
        | "residence_visa"
        | "salary_certificate"
        | "bank_statement"
        | "contract"
        | "receipt"
        | "other";
      label: string | null;
      /** @enum {string} */
      status:
        | "awaiting_upload"
        | "pending_review"
        | "verified"
        | "rejected"
        | "cancelled";
      revision: number;
      dueDate: string | null;
      message: string | null;
      rejectionReason: string | null;
      overdue: boolean;
      reviewedAt: string | null;
      allowedActions: (
        "submit" | "remind" | "review" | "cancel" | "download"
      )[];
      submission:
        | (
            | components["schemas"]["DocumentVersion"]
            | components["schemas"]["StaffPersonalSubmission"]
          )
        | null;
    };
    PersonalDocumentGrant: {
      /** Format: uuid */
      grantId: string;
      /** Format: uuid */
      versionId: string;
      enquiryLabel: string;
      agentDisplayName: string | null;
      /** Format: date-time */
      sharedAt: string;
      revision: number;
    };
    PersonalLibraryItem: {
      currentVersion: components["schemas"]["DocumentVersion"];
      revision: number;
      grants: components["schemas"]["PersonalDocumentGrant"][];
    };
    SharedTransactionRecord: {
      /** Format: uuid */
      shareId: string;
      version: components["schemas"]["DocumentVersion"];
      enquiryLabel: string;
      agentDisplayName: string | null;
      /** Format: date-time */
      sharedAt: string;
      revision: number;
    };
    StaffTransactionRecord: {
      version: components["schemas"]["DocumentVersion"];
      revision: number;
      dealId: string | null;
      activeShareId: string | null;
      activeShareRevision: number | null;
      allowedActions: ("download" | "replace" | "share" | "withdraw")[];
    };
    PersonalLibraryPage: {
      page: number;
      pageSize: number;
      total: number;
      items: components["schemas"]["PersonalLibraryItem"][];
    };
    ClientDocumentRequestPage: {
      page: number;
      pageSize: number;
      total: number;
      verified: number;
      required: number;
      items: components["schemas"]["ClientDocumentRequest"][];
    };
    SharedTransactionRecordPage: {
      page: number;
      pageSize: number;
      total: number;
      items: components["schemas"]["SharedTransactionRecord"][];
    };
    StaffDocumentRequestPage: {
      page: number;
      pageSize: number;
      total: number;
      verified: number;
      required: number;
      linkRevision: string | null;
      clientName: string | null;
      writable: boolean;
      items: components["schemas"]["StaffDocumentRequest"][];
    };
    StaffTransactionRecordPage: {
      page: number;
      pageSize: number;
      total: number;
      linkRevision: string | null;
      clientName: string | null;
      writable: boolean;
      eligibleDealId: string | null;
      items: components["schemas"]["StaffTransactionRecord"][];
    };
    CreatedDocumentRequests: {
      items: components["schemas"]["StaffDocumentRequest"][];
    };
    DocumentRequestInput: {
      linkRevision: string;
      items: {
        /** @enum {string} */
        type:
          | "emirates_id"
          | "passport"
          | "residence_visa"
          | "salary_certificate"
          | "bank_statement"
          | "contract"
          | "receipt"
          | "other";
        /** @description A trimmed label is required exactly when type is other. */
        label?: string;
      }[];
      /**
       * Format: date
       * @description Current or future Dubai calendar date.
       */
      dueDate?: string;
      message?: string;
    };
    NewPersonalDocument: {
      /** @enum {string} */
      type:
        | "emirates_id"
        | "passport"
        | "residence_visa"
        | "salary_certificate"
        | "bank_statement";
    };
    NewTransactionRecord: {
      /** @enum {string} */
      type: "contract" | "receipt" | "other";
      /** @description A trimmed label is required exactly when type is other. */
      label?: string;
      /** Format: uuid */
      dealId?: string;
    };
    DocumentRevisionInput: {
      expectedRevision: number;
    };
    LinkedDocumentRevisionInput: {
      expectedRevision: number;
      linkRevision: string;
    };
    DocumentReviewInput: {
      expectedRevision: number;
      /** @enum {string} */
      decision: "verify" | "reject";
      /** @description Required for reject, otherwise omitted. */
      reason?: string;
    };
    ReusePersonalDocument: {
      expectedRevision: number;
      /** Format: uuid */
      versionId: string;
    };
    ShareTransactionRecord: {
      expectedRevision: number;
      linkRevision: string;
      /** Format: uuid */
      versionId: string;
    };
    PrivateDocumentError: {
      error: {
        code: string;
        message: string;
        /** Format: uuid */
        requestId: string;
      };
    };
  };
  responses: {
    /** @description Safe error envelope for malformed input, access denial, conflict, invalid files, or unavailable validation or storage. */
    PrivateDocumentFailure: {
      headers: {
        "Cache-Control": components["headers"]["PrivateDocumentNoStore"];
        [name: string]: unknown;
      };
      content: {
        "application/json": components["schemas"]["PrivateDocumentError"];
      };
    };
    /** @description Request, upload or reminder limit reached. */
    PrivateDocumentRateError: {
      headers: {
        "Cache-Control": components["headers"]["PrivateDocumentNoStore"];
        /** @description Seconds until another request may be attempted. */
        "Retry-After"?: number;
        [name: string]: unknown;
      };
      content: {
        "application/json": components["schemas"]["PrivateDocumentError"];
      };
    };
  };
  parameters: {
    LeadId: string;
    DocumentId: string;
    RequestId: string;
    ShareId: string;
    GrantId: string;
    FileId: string;
    Page: number;
    PageSize: number;
    FileMode: "preview" | "download";
    Origin: string;
    IdempotencyKey: string;
    RevisionMatch: string;
  };
  requestBodies: never;
  headers: {
    /** @description Document data is private and must not be cached. */
    PrivateDocumentNoStore: "private, no-store";
  };
  pathItems: never;
}
export type $defs = Record<string, never>;
export interface operations {
  getDocumentsAvailability: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Configured feature availability */
      200: {
        headers: {
          "Cache-Control"?: "no-store";
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["DocumentsAvailability"];
        };
      };
    };
  };
  listPersonalDocuments: {
    parameters: {
      query?: {
        page?: components["parameters"]["Page"];
        pageSize?: components["parameters"]["PageSize"];
      };
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description A page of authorized resources */
      200: {
        headers: {
          "Cache-Control": components["headers"]["PrivateDocumentNoStore"];
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["PersonalLibraryPage"];
        };
      };
      401: components["responses"]["PrivateDocumentFailure"];
      403: components["responses"]["PrivateDocumentFailure"];
      404: components["responses"]["PrivateDocumentFailure"];
      422: components["responses"]["PrivateDocumentFailure"];
      429: components["responses"]["PrivateDocumentRateError"];
      500: components["responses"]["PrivateDocumentFailure"];
    };
  };
  uploadPersonalDocument: {
    parameters: {
      query?: never;
      header: {
        Origin: components["parameters"]["Origin"];
        "Idempotency-Key": components["parameters"]["IdempotencyKey"];
      };
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        "multipart/form-data": {
          /** @description UTF-8 JSON serialized as a text part. Validate against NewPersonalDocument. */
          metadata: string;
          /** @description Repeated files parts; 1 byte–10 MiB each and 25 MiB combined. PDF, JPEG or PNG. */
          files: string[];
        };
      };
    };
    responses: {
      /** @description Authorized mutation outcome */
      201: {
        headers: {
          "Cache-Control": components["headers"]["PrivateDocumentNoStore"];
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["PersonalLibraryItem"];
        };
      };
      400: components["responses"]["PrivateDocumentFailure"];
      401: components["responses"]["PrivateDocumentFailure"];
      403: components["responses"]["PrivateDocumentFailure"];
      404: components["responses"]["PrivateDocumentFailure"];
      409: components["responses"]["PrivateDocumentFailure"];
      413: components["responses"]["PrivateDocumentFailure"];
      415: components["responses"]["PrivateDocumentFailure"];
      422: components["responses"]["PrivateDocumentFailure"];
      429: components["responses"]["PrivateDocumentRateError"];
      500: components["responses"]["PrivateDocumentFailure"];
      503: components["responses"]["PrivateDocumentFailure"];
    };
  };
  listClientDocumentRequests: {
    parameters: {
      query?: {
        page?: components["parameters"]["Page"];
        pageSize?: components["parameters"]["PageSize"];
      };
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description A page of authorized resources */
      200: {
        headers: {
          "Cache-Control": components["headers"]["PrivateDocumentNoStore"];
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ClientDocumentRequestPage"];
        };
      };
      401: components["responses"]["PrivateDocumentFailure"];
      403: components["responses"]["PrivateDocumentFailure"];
      404: components["responses"]["PrivateDocumentFailure"];
      422: components["responses"]["PrivateDocumentFailure"];
      429: components["responses"]["PrivateDocumentRateError"];
      500: components["responses"]["PrivateDocumentFailure"];
    };
  };
  listSharedDocumentRecords: {
    parameters: {
      query?: {
        page?: components["parameters"]["Page"];
        pageSize?: components["parameters"]["PageSize"];
      };
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description A page of authorized resources */
      200: {
        headers: {
          "Cache-Control": components["headers"]["PrivateDocumentNoStore"];
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["SharedTransactionRecordPage"];
        };
      };
      401: components["responses"]["PrivateDocumentFailure"];
      403: components["responses"]["PrivateDocumentFailure"];
      404: components["responses"]["PrivateDocumentFailure"];
      422: components["responses"]["PrivateDocumentFailure"];
      429: components["responses"]["PrivateDocumentRateError"];
      500: components["responses"]["PrivateDocumentFailure"];
    };
  };
  listStaffDocumentRequests: {
    parameters: {
      query?: {
        page?: components["parameters"]["Page"];
        pageSize?: components["parameters"]["PageSize"];
      };
      header?: never;
      path: {
        leadId: components["parameters"]["LeadId"];
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description A page of authorized resources */
      200: {
        headers: {
          "Cache-Control": components["headers"]["PrivateDocumentNoStore"];
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["StaffDocumentRequestPage"];
        };
      };
      401: components["responses"]["PrivateDocumentFailure"];
      403: components["responses"]["PrivateDocumentFailure"];
      404: components["responses"]["PrivateDocumentFailure"];
      422: components["responses"]["PrivateDocumentFailure"];
      429: components["responses"]["PrivateDocumentRateError"];
      500: components["responses"]["PrivateDocumentFailure"];
    };
  };
  createStaffDocumentRequests: {
    parameters: {
      query?: never;
      header: {
        Origin: components["parameters"]["Origin"];
        "Idempotency-Key": components["parameters"]["IdempotencyKey"];
      };
      path: {
        leadId: components["parameters"]["LeadId"];
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["DocumentRequestInput"];
      };
    };
    responses: {
      /** @description Authorized mutation outcome */
      201: {
        headers: {
          "Cache-Control": components["headers"]["PrivateDocumentNoStore"];
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["CreatedDocumentRequests"];
        };
      };
      400: components["responses"]["PrivateDocumentFailure"];
      401: components["responses"]["PrivateDocumentFailure"];
      403: components["responses"]["PrivateDocumentFailure"];
      404: components["responses"]["PrivateDocumentFailure"];
      409: components["responses"]["PrivateDocumentFailure"];
      413: components["responses"]["PrivateDocumentFailure"];
      415: components["responses"]["PrivateDocumentFailure"];
      422: components["responses"]["PrivateDocumentFailure"];
      429: components["responses"]["PrivateDocumentRateError"];
      500: components["responses"]["PrivateDocumentFailure"];
    };
  };
  listStaffDocumentRecords: {
    parameters: {
      query?: {
        page?: components["parameters"]["Page"];
        pageSize?: components["parameters"]["PageSize"];
      };
      header?: never;
      path: {
        leadId: components["parameters"]["LeadId"];
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description A page of authorized resources */
      200: {
        headers: {
          "Cache-Control": components["headers"]["PrivateDocumentNoStore"];
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["StaffTransactionRecordPage"];
        };
      };
      401: components["responses"]["PrivateDocumentFailure"];
      403: components["responses"]["PrivateDocumentFailure"];
      404: components["responses"]["PrivateDocumentFailure"];
      422: components["responses"]["PrivateDocumentFailure"];
      429: components["responses"]["PrivateDocumentRateError"];
      500: components["responses"]["PrivateDocumentFailure"];
    };
  };
  uploadStaffDocumentRecord: {
    parameters: {
      query?: never;
      header: {
        Origin: components["parameters"]["Origin"];
        "Idempotency-Key": components["parameters"]["IdempotencyKey"];
      };
      path: {
        leadId: components["parameters"]["LeadId"];
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "multipart/form-data": {
          /** @description UTF-8 JSON serialized as a text part. Validate against NewTransactionRecord. */
          metadata: string;
          /** @description Repeated files parts; 1 byte–10 MiB each and 25 MiB combined. PDF, JPEG or PNG. */
          files: string[];
        };
      };
    };
    responses: {
      /** @description Authorized mutation outcome */
      201: {
        headers: {
          "Cache-Control": components["headers"]["PrivateDocumentNoStore"];
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["StaffTransactionRecord"];
        };
      };
      400: components["responses"]["PrivateDocumentFailure"];
      401: components["responses"]["PrivateDocumentFailure"];
      403: components["responses"]["PrivateDocumentFailure"];
      404: components["responses"]["PrivateDocumentFailure"];
      409: components["responses"]["PrivateDocumentFailure"];
      413: components["responses"]["PrivateDocumentFailure"];
      415: components["responses"]["PrivateDocumentFailure"];
      422: components["responses"]["PrivateDocumentFailure"];
      429: components["responses"]["PrivateDocumentRateError"];
      500: components["responses"]["PrivateDocumentFailure"];
      503: components["responses"]["PrivateDocumentFailure"];
    };
  };
  readPersonalDocumentFile: {
    parameters: {
      query: {
        mode: components["parameters"]["FileMode"];
      };
      header?: never;
      path: {
        documentId: components["parameters"]["DocumentId"];
        fileId: components["parameters"]["FileId"];
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Authorized attachment or raster preview */
      200: {
        headers: {
          "Cache-Control": components["headers"]["PrivateDocumentNoStore"];
          /** @description Inline raster preview or attachment with a generated filename. */
          "Content-Disposition"?: string;
          "X-Content-Type-Options"?: "nosniff";
          "Content-Security-Policy"?: "default-src 'none'; sandbox";
          [name: string]: unknown;
        };
        content: {
          "application/pdf": string;
          "image/jpeg": string;
          "image/png": string;
        };
      };
      401: components["responses"]["PrivateDocumentFailure"];
      403: components["responses"]["PrivateDocumentFailure"];
      404: components["responses"]["PrivateDocumentFailure"];
      415: components["responses"]["PrivateDocumentFailure"];
      422: components["responses"]["PrivateDocumentFailure"];
      429: components["responses"]["PrivateDocumentRateError"];
      500: components["responses"]["PrivateDocumentFailure"];
      503: components["responses"]["PrivateDocumentFailure"];
    };
  };
  readClientDocumentRequestFile: {
    parameters: {
      query: {
        mode: components["parameters"]["FileMode"];
      };
      header?: never;
      path: {
        requestId: components["parameters"]["RequestId"];
        fileId: components["parameters"]["FileId"];
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Authorized attachment or raster preview */
      200: {
        headers: {
          "Cache-Control": components["headers"]["PrivateDocumentNoStore"];
          /** @description Inline raster preview or attachment with a generated filename. */
          "Content-Disposition"?: string;
          "X-Content-Type-Options"?: "nosniff";
          "Content-Security-Policy"?: "default-src 'none'; sandbox";
          [name: string]: unknown;
        };
        content: {
          "application/pdf": string;
          "image/jpeg": string;
          "image/png": string;
        };
      };
      401: components["responses"]["PrivateDocumentFailure"];
      403: components["responses"]["PrivateDocumentFailure"];
      404: components["responses"]["PrivateDocumentFailure"];
      415: components["responses"]["PrivateDocumentFailure"];
      422: components["responses"]["PrivateDocumentFailure"];
      429: components["responses"]["PrivateDocumentRateError"];
      500: components["responses"]["PrivateDocumentFailure"];
      503: components["responses"]["PrivateDocumentFailure"];
    };
  };
  readSharedDocumentFile: {
    parameters: {
      query: {
        mode: components["parameters"]["FileMode"];
      };
      header?: never;
      path: {
        shareId: components["parameters"]["ShareId"];
        fileId: components["parameters"]["FileId"];
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Authorized attachment or raster preview */
      200: {
        headers: {
          "Cache-Control": components["headers"]["PrivateDocumentNoStore"];
          /** @description Inline raster preview or attachment with a generated filename. */
          "Content-Disposition"?: string;
          "X-Content-Type-Options"?: "nosniff";
          "Content-Security-Policy"?: "default-src 'none'; sandbox";
          [name: string]: unknown;
        };
        content: {
          "application/pdf": string;
          "image/jpeg": string;
          "image/png": string;
        };
      };
      401: components["responses"]["PrivateDocumentFailure"];
      403: components["responses"]["PrivateDocumentFailure"];
      404: components["responses"]["PrivateDocumentFailure"];
      415: components["responses"]["PrivateDocumentFailure"];
      422: components["responses"]["PrivateDocumentFailure"];
      429: components["responses"]["PrivateDocumentRateError"];
      500: components["responses"]["PrivateDocumentFailure"];
      503: components["responses"]["PrivateDocumentFailure"];
    };
  };
  readStaffDocumentRequestFile: {
    parameters: {
      query: {
        mode: components["parameters"]["FileMode"];
      };
      header?: never;
      path: {
        leadId: components["parameters"]["LeadId"];
        requestId: components["parameters"]["RequestId"];
        fileId: components["parameters"]["FileId"];
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Authorized attachment or raster preview */
      200: {
        headers: {
          "Cache-Control": components["headers"]["PrivateDocumentNoStore"];
          /** @description Inline raster preview or attachment with a generated filename. */
          "Content-Disposition"?: string;
          "X-Content-Type-Options"?: "nosniff";
          "Content-Security-Policy"?: "default-src 'none'; sandbox";
          [name: string]: unknown;
        };
        content: {
          "application/pdf": string;
          "image/jpeg": string;
          "image/png": string;
        };
      };
      401: components["responses"]["PrivateDocumentFailure"];
      403: components["responses"]["PrivateDocumentFailure"];
      404: components["responses"]["PrivateDocumentFailure"];
      415: components["responses"]["PrivateDocumentFailure"];
      422: components["responses"]["PrivateDocumentFailure"];
      429: components["responses"]["PrivateDocumentRateError"];
      500: components["responses"]["PrivateDocumentFailure"];
      503: components["responses"]["PrivateDocumentFailure"];
    };
  };
  readStaffDocumentRecordFile: {
    parameters: {
      query: {
        mode: components["parameters"]["FileMode"];
      };
      header?: never;
      path: {
        leadId: components["parameters"]["LeadId"];
        documentId: components["parameters"]["DocumentId"];
        fileId: components["parameters"]["FileId"];
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Authorized attachment or raster preview */
      200: {
        headers: {
          "Cache-Control": components["headers"]["PrivateDocumentNoStore"];
          /** @description Inline raster preview or attachment with a generated filename. */
          "Content-Disposition"?: string;
          "X-Content-Type-Options"?: "nosniff";
          "Content-Security-Policy"?: "default-src 'none'; sandbox";
          [name: string]: unknown;
        };
        content: {
          "application/pdf": string;
          "image/jpeg": string;
          "image/png": string;
        };
      };
      401: components["responses"]["PrivateDocumentFailure"];
      403: components["responses"]["PrivateDocumentFailure"];
      404: components["responses"]["PrivateDocumentFailure"];
      415: components["responses"]["PrivateDocumentFailure"];
      422: components["responses"]["PrivateDocumentFailure"];
      429: components["responses"]["PrivateDocumentRateError"];
      500: components["responses"]["PrivateDocumentFailure"];
      503: components["responses"]["PrivateDocumentFailure"];
    };
  };
  replacePersonalDocument: {
    parameters: {
      query?: never;
      header: {
        Origin: components["parameters"]["Origin"];
        "Idempotency-Key": components["parameters"]["IdempotencyKey"];
      };
      path: {
        documentId: components["parameters"]["DocumentId"];
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "multipart/form-data": {
          /** @description UTF-8 JSON serialized as a text part. Validate against DocumentRevisionInput. */
          metadata: string;
          /** @description Repeated files parts; 1 byte–10 MiB each and 25 MiB combined. PDF, JPEG or PNG. */
          files: string[];
        };
      };
    };
    responses: {
      /** @description Authorized mutation outcome */
      201: {
        headers: {
          "Cache-Control": components["headers"]["PrivateDocumentNoStore"];
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["PersonalLibraryItem"];
        };
      };
      400: components["responses"]["PrivateDocumentFailure"];
      401: components["responses"]["PrivateDocumentFailure"];
      403: components["responses"]["PrivateDocumentFailure"];
      404: components["responses"]["PrivateDocumentFailure"];
      409: components["responses"]["PrivateDocumentFailure"];
      413: components["responses"]["PrivateDocumentFailure"];
      415: components["responses"]["PrivateDocumentFailure"];
      422: components["responses"]["PrivateDocumentFailure"];
      429: components["responses"]["PrivateDocumentRateError"];
      500: components["responses"]["PrivateDocumentFailure"];
      503: components["responses"]["PrivateDocumentFailure"];
    };
  };
  submitClientDocumentRequest: {
    parameters: {
      query?: never;
      header: {
        Origin: components["parameters"]["Origin"];
        "Idempotency-Key": components["parameters"]["IdempotencyKey"];
      };
      path: {
        requestId: components["parameters"]["RequestId"];
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["ReusePersonalDocument"];
        "multipart/form-data": {
          /** @description UTF-8 JSON serialized as a text part. Validate against DocumentRevisionInput. */
          metadata: string;
          /** @description Repeated files parts; 1 byte–10 MiB each and 25 MiB combined. PDF, JPEG or PNG. */
          files: string[];
        };
      };
    };
    responses: {
      /** @description Authorized mutation outcome */
      200: {
        headers: {
          "Cache-Control": components["headers"]["PrivateDocumentNoStore"];
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ClientDocumentRequest"];
        };
      };
      400: components["responses"]["PrivateDocumentFailure"];
      401: components["responses"]["PrivateDocumentFailure"];
      403: components["responses"]["PrivateDocumentFailure"];
      404: components["responses"]["PrivateDocumentFailure"];
      409: components["responses"]["PrivateDocumentFailure"];
      413: components["responses"]["PrivateDocumentFailure"];
      415: components["responses"]["PrivateDocumentFailure"];
      422: components["responses"]["PrivateDocumentFailure"];
      429: components["responses"]["PrivateDocumentRateError"];
      500: components["responses"]["PrivateDocumentFailure"];
      503: components["responses"]["PrivateDocumentFailure"];
    };
  };
  revokePersonalDocumentGrant: {
    parameters: {
      query?: never;
      header: {
        Origin: components["parameters"]["Origin"];
        "Idempotency-Key": components["parameters"]["IdempotencyKey"];
        "If-Match": components["parameters"]["RevisionMatch"];
      };
      path: {
        grantId: components["parameters"]["GrantId"];
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Operation completed */
      204: {
        headers: {
          "Cache-Control": components["headers"]["PrivateDocumentNoStore"];
          [name: string]: unknown;
        };
        content?: never;
      };
      400: components["responses"]["PrivateDocumentFailure"];
      401: components["responses"]["PrivateDocumentFailure"];
      403: components["responses"]["PrivateDocumentFailure"];
      404: components["responses"]["PrivateDocumentFailure"];
      409: components["responses"]["PrivateDocumentFailure"];
      413: components["responses"]["PrivateDocumentFailure"];
      415: components["responses"]["PrivateDocumentFailure"];
      422: components["responses"]["PrivateDocumentFailure"];
      429: components["responses"]["PrivateDocumentRateError"];
      500: components["responses"]["PrivateDocumentFailure"];
    };
  };
  submitStaffDocumentRequest: {
    parameters: {
      query?: never;
      header: {
        Origin: components["parameters"]["Origin"];
        "Idempotency-Key": components["parameters"]["IdempotencyKey"];
      };
      path: {
        leadId: components["parameters"]["LeadId"];
        requestId: components["parameters"]["RequestId"];
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "multipart/form-data": {
          /** @description UTF-8 JSON serialized as a text part. Validate against LinkedDocumentRevisionInput. */
          metadata: string;
          /** @description Repeated files parts; 1 byte–10 MiB each and 25 MiB combined. PDF, JPEG or PNG. */
          files: string[];
        };
      };
    };
    responses: {
      /** @description Authorized mutation outcome */
      200: {
        headers: {
          "Cache-Control": components["headers"]["PrivateDocumentNoStore"];
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["StaffDocumentRequest"];
        };
      };
      400: components["responses"]["PrivateDocumentFailure"];
      401: components["responses"]["PrivateDocumentFailure"];
      403: components["responses"]["PrivateDocumentFailure"];
      404: components["responses"]["PrivateDocumentFailure"];
      409: components["responses"]["PrivateDocumentFailure"];
      413: components["responses"]["PrivateDocumentFailure"];
      415: components["responses"]["PrivateDocumentFailure"];
      422: components["responses"]["PrivateDocumentFailure"];
      429: components["responses"]["PrivateDocumentRateError"];
      500: components["responses"]["PrivateDocumentFailure"];
      503: components["responses"]["PrivateDocumentFailure"];
    };
  };
  reviewStaffDocumentRequest: {
    parameters: {
      query?: never;
      header: {
        Origin: components["parameters"]["Origin"];
        "Idempotency-Key": components["parameters"]["IdempotencyKey"];
      };
      path: {
        leadId: components["parameters"]["LeadId"];
        requestId: components["parameters"]["RequestId"];
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["DocumentReviewInput"];
      };
    };
    responses: {
      /** @description Authorized mutation outcome */
      200: {
        headers: {
          "Cache-Control": components["headers"]["PrivateDocumentNoStore"];
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["StaffDocumentRequest"];
        };
      };
      400: components["responses"]["PrivateDocumentFailure"];
      401: components["responses"]["PrivateDocumentFailure"];
      403: components["responses"]["PrivateDocumentFailure"];
      404: components["responses"]["PrivateDocumentFailure"];
      409: components["responses"]["PrivateDocumentFailure"];
      413: components["responses"]["PrivateDocumentFailure"];
      415: components["responses"]["PrivateDocumentFailure"];
      422: components["responses"]["PrivateDocumentFailure"];
      429: components["responses"]["PrivateDocumentRateError"];
      500: components["responses"]["PrivateDocumentFailure"];
    };
  };
  cancelStaffDocumentRequest: {
    parameters: {
      query?: never;
      header: {
        Origin: components["parameters"]["Origin"];
        "Idempotency-Key": components["parameters"]["IdempotencyKey"];
      };
      path: {
        leadId: components["parameters"]["LeadId"];
        requestId: components["parameters"]["RequestId"];
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["LinkedDocumentRevisionInput"];
      };
    };
    responses: {
      /** @description Authorized mutation outcome */
      200: {
        headers: {
          "Cache-Control": components["headers"]["PrivateDocumentNoStore"];
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["StaffDocumentRequest"];
        };
      };
      400: components["responses"]["PrivateDocumentFailure"];
      401: components["responses"]["PrivateDocumentFailure"];
      403: components["responses"]["PrivateDocumentFailure"];
      404: components["responses"]["PrivateDocumentFailure"];
      409: components["responses"]["PrivateDocumentFailure"];
      413: components["responses"]["PrivateDocumentFailure"];
      415: components["responses"]["PrivateDocumentFailure"];
      422: components["responses"]["PrivateDocumentFailure"];
      429: components["responses"]["PrivateDocumentRateError"];
      500: components["responses"]["PrivateDocumentFailure"];
    };
  };
  remindStaffDocumentRequest: {
    parameters: {
      query?: never;
      header: {
        Origin: components["parameters"]["Origin"];
        "Idempotency-Key": components["parameters"]["IdempotencyKey"];
      };
      path: {
        leadId: components["parameters"]["LeadId"];
        requestId: components["parameters"]["RequestId"];
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["LinkedDocumentRevisionInput"];
      };
    };
    responses: {
      /** @description Operation completed */
      204: {
        headers: {
          "Cache-Control": components["headers"]["PrivateDocumentNoStore"];
          [name: string]: unknown;
        };
        content?: never;
      };
      400: components["responses"]["PrivateDocumentFailure"];
      401: components["responses"]["PrivateDocumentFailure"];
      403: components["responses"]["PrivateDocumentFailure"];
      404: components["responses"]["PrivateDocumentFailure"];
      409: components["responses"]["PrivateDocumentFailure"];
      413: components["responses"]["PrivateDocumentFailure"];
      415: components["responses"]["PrivateDocumentFailure"];
      422: components["responses"]["PrivateDocumentFailure"];
      429: components["responses"]["PrivateDocumentRateError"];
      500: components["responses"]["PrivateDocumentFailure"];
    };
  };
  replaceStaffDocumentRecord: {
    parameters: {
      query?: never;
      header: {
        Origin: components["parameters"]["Origin"];
        "Idempotency-Key": components["parameters"]["IdempotencyKey"];
      };
      path: {
        leadId: components["parameters"]["LeadId"];
        documentId: components["parameters"]["DocumentId"];
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "multipart/form-data": {
          /** @description UTF-8 JSON serialized as a text part. Validate against DocumentRevisionInput. */
          metadata: string;
          /** @description Repeated files parts; 1 byte–10 MiB each and 25 MiB combined. PDF, JPEG or PNG. */
          files: string[];
        };
      };
    };
    responses: {
      /** @description Authorized mutation outcome */
      201: {
        headers: {
          "Cache-Control": components["headers"]["PrivateDocumentNoStore"];
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["StaffTransactionRecord"];
        };
      };
      400: components["responses"]["PrivateDocumentFailure"];
      401: components["responses"]["PrivateDocumentFailure"];
      403: components["responses"]["PrivateDocumentFailure"];
      404: components["responses"]["PrivateDocumentFailure"];
      409: components["responses"]["PrivateDocumentFailure"];
      413: components["responses"]["PrivateDocumentFailure"];
      415: components["responses"]["PrivateDocumentFailure"];
      422: components["responses"]["PrivateDocumentFailure"];
      429: components["responses"]["PrivateDocumentRateError"];
      500: components["responses"]["PrivateDocumentFailure"];
      503: components["responses"]["PrivateDocumentFailure"];
    };
  };
  shareStaffDocumentRecord: {
    parameters: {
      query?: never;
      header: {
        Origin: components["parameters"]["Origin"];
        "Idempotency-Key": components["parameters"]["IdempotencyKey"];
      };
      path: {
        leadId: components["parameters"]["LeadId"];
        documentId: components["parameters"]["DocumentId"];
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["ShareTransactionRecord"];
      };
    };
    responses: {
      /** @description Authorized mutation outcome */
      201: {
        headers: {
          "Cache-Control": components["headers"]["PrivateDocumentNoStore"];
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["SharedTransactionRecord"];
        };
      };
      400: components["responses"]["PrivateDocumentFailure"];
      401: components["responses"]["PrivateDocumentFailure"];
      403: components["responses"]["PrivateDocumentFailure"];
      404: components["responses"]["PrivateDocumentFailure"];
      409: components["responses"]["PrivateDocumentFailure"];
      413: components["responses"]["PrivateDocumentFailure"];
      415: components["responses"]["PrivateDocumentFailure"];
      422: components["responses"]["PrivateDocumentFailure"];
      429: components["responses"]["PrivateDocumentRateError"];
      500: components["responses"]["PrivateDocumentFailure"];
    };
  };
  withdrawStaffDocumentShare: {
    parameters: {
      query?: never;
      header: {
        Origin: components["parameters"]["Origin"];
        "Idempotency-Key": components["parameters"]["IdempotencyKey"];
        "If-Match": components["parameters"]["RevisionMatch"];
      };
      path: {
        leadId: components["parameters"]["LeadId"];
        shareId: components["parameters"]["ShareId"];
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Operation completed */
      204: {
        headers: {
          "Cache-Control": components["headers"]["PrivateDocumentNoStore"];
          [name: string]: unknown;
        };
        content?: never;
      };
      400: components["responses"]["PrivateDocumentFailure"];
      401: components["responses"]["PrivateDocumentFailure"];
      403: components["responses"]["PrivateDocumentFailure"];
      404: components["responses"]["PrivateDocumentFailure"];
      409: components["responses"]["PrivateDocumentFailure"];
      413: components["responses"]["PrivateDocumentFailure"];
      415: components["responses"]["PrivateDocumentFailure"];
      422: components["responses"]["PrivateDocumentFailure"];
      429: components["responses"]["PrivateDocumentRateError"];
      500: components["responses"]["PrivateDocumentFailure"];
    };
  };
}
