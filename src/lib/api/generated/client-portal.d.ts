/** Generated from docs/contracts/client-portal.openapi.yaml. Do not edit. */
export interface paths {
  "/api/v1/public/client-portal": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Read whether the portal is enabled */
    get: operations["getClientPortalAvailability"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/client/saved-properties": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * List the current client’s saved properties
     * @description Orders by savedAt descending then propertyId ascending. Private or unavailable listings return only their saved identifier and date.
     */
    get: operations["listClientSavedProperties"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/client/saved-properties/state": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * Read the current client’s saved property IDs
     * @description Includes unavailable saved properties. Accepts no query parameters.
     */
    get: operations["getClientSavedPropertyIds"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/client/saved-properties/{propertyId}": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    /**
     * Save an available published property
     * @description An existing save succeeds even at the 200-property limit. A new save at capacity returns SAVED_PROPERTY_LIMIT. No request body.
     */
    put: operations["saveClientProperty"];
    post?: never;
    /** Remove the current client’s saved property */
    delete: operations["removeClientSavedProperty"];
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/client/viewings": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * List the current client’s linked viewing appointments
     * @description Upcoming includes scheduled appointments starting at or after now, earliest first. History includes every other appointment, latest first. The appointment ID breaks start-time ties in the same direction.
     */
    get: operations["listClientViewings"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/client/invitations/accept": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * Accept an invitation as its verified recipient
     * @description Same-account replay succeeds while the original link exists. Invalid claims return INVITATION_INVALID without lead or recipient details.
     */
    post: operations["acceptClientInvitation"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/staff/leads/{leadId}/client-portal": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Read current staff-visible invitation and link status */
    get: operations["getLeadClientPortalStatus"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/staff/leads/{leadId}/client-invitations": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * Submit an invitation to the current lead email
     * @description Agents need current assignment. Managers and admins may invite agency-wide. Only confirmed SMTP submission and a second live authorization check activate the staged invitation.
     */
    post: operations["issueLeadClientInvitation"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/staff/leads/{leadId}/client-invitations/{invitationId}": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    post?: never;
    /** Revoke an invitation for an accessible lead */
    delete: operations["revokeLeadClientInvitation"];
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/staff/leads/{leadId}/client-link": {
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
     * Unlink the client and invalidate outstanding invitations
     * @description Requires a current manager or admin. Idempotent.
     */
    delete: operations["unlinkLeadClient"];
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/client-auth/sign-up/email": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Register a client and submit verification mail */
    post: operations["signUpClient"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/client-auth/sign-in/email": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Sign in with verified email and password */
    post: operations["signInClient"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/client-auth/sign-out": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Sign out of the client portal */
    post: operations["signOutClient"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/client-auth/get-session": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Read the live client identity or null */
    get: operations["getClientSession"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/client-auth/send-verification-email": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Request a verification email */
    post: operations["sendClientVerification"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/client-auth/verify-email": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Verify a client email without creating a session */
    get: operations["verifyClientEmail"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/client-auth/request-password-reset": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Request a password reset email */
    post: operations["requestClientPasswordReset"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/client-auth/reset-password": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Reset the password and revoke client sessions */
    post: operations["resetClientPassword"];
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
    ClientSavedProperty:
      | {
          /** Format: uuid */
          propertyId: string;
          /** Format: date-time */
          savedAt: string;
          /** @constant */
          available: true;
          property: components["schemas"]["PublicPropertySummary"];
        }
      | {
          /** Format: uuid */
          propertyId: string;
          /** Format: date-time */
          savedAt: string;
          /** @constant */
          available: false;
          property: null;
        };
    ClientSavedPropertyPage: {
      items: components["schemas"]["ClientSavedProperty"][];
      page: number;
      pageSize: number;
      total: number;
    };
    ClientViewing: {
      /** Format: uuid */
      id: string;
      property: {
        title: string;
        location: string | null;
        /** @description Application-relative link to a currently public listing. */
        publicUrl: string | null;
      };
      /** Format: date-time */
      startsAt: string;
      /** Format: date-time */
      endsAt: string;
      /** @enum {string} */
      status: "scheduled" | "completed" | "cancelled";
    };
    ClientViewingPage: {
      items: components["schemas"]["ClientViewing"][];
      page: number;
      pageSize: number;
      total: number;
    };
    ClientPortalStatus: {
      linked: boolean;
      pendingInvitation: null | {
        /** Format: uuid */
        id: string;
        /** Format: date-time */
        expiresAt: string;
        valid: boolean;
      };
    };
    ClientInvitationSubmitted: {
      /** Format: uuid */
      invitationId: string;
      /** Format: date-time */
      expiresAt: string;
      /** @constant */
      delivery: "submitted";
    };
    ClientSavedPropertyIds: {
      propertyIds: string[];
    };
    ClientSavedState: {
      /** Format: uuid */
      propertyId: string;
      /** @constant */
      saved: true;
    };
    ClientPortalAvailability: {
      enabled: boolean;
    };
    ClientInvitationAccepted: {
      /** @constant */
      linked: true;
    };
    ClientInvitationInput: {
      expectedVersion: number;
    };
    ClientInvitationToken: {
      token: string;
    };
    ClientPortalError: {
      error: {
        code: string;
        message: string;
        requestId: string;
      };
    };
    ClientSignupInput: {
      name: string;
      /** Format: email */
      email: string;
      password: string;
      /**
       * Format: uri
       * @description If supplied, must equal APP_ORIGIN/portal/verify-email.
       */
      callbackURL?: string;
    };
    ClientSigninInput: {
      /** Format: email */
      email: string;
      password: string;
      rememberMe?: boolean;
    };
    ClientResendInput: {
      /** Format: email */
      email: string;
      /**
       * Format: uri
       * @description If supplied, must equal APP_ORIGIN/portal/verify-email.
       */
      callbackURL?: string;
    };
    ClientRecoveryInput: {
      /** Format: email */
      email: string;
      /**
       * Format: uri
       * @description If supplied, must equal APP_ORIGIN/portal/reset-password.
       */
      redirectTo?: string;
    };
    ClientResetInput: {
      newPassword: string;
      token: string;
    };
    ClientAuthAcknowledgement: {
      /** @constant */
      status: true;
    };
    ClientAuthUser: {
      id: string;
      name: string;
      /** Format: email */
      email: string;
      emailVerified: boolean;
      image?: string | null;
      /** Format: date-time */
      createdAt: string;
      /** Format: date-time */
      updatedAt: string;
    };
    ClientAuthSession: {
      id: string;
      userId: string;
      token: string;
      /** Format: date-time */
      expiresAt: string;
      /** Format: date-time */
      createdAt: string;
      /** Format: date-time */
      updatedAt: string;
      ipAddress?: string | null;
      userAgent?: string | null;
    };
    ClientAuthSessionResult: null | {
      session: components["schemas"]["ClientAuthSession"];
      user: components["schemas"]["ClientAuthUser"];
    };
    ClientSigninResult: {
      redirect: boolean;
      token: string;
      url?: string | null;
      user: components["schemas"]["ClientAuthUser"];
    };
    ClientVerifyResult: {
      /** @constant */
      status: true;
      user: null;
    };
    ClientAuthError: {
      code?: string;
      message?: string;
    };
    Photo: {
      /** Format: uuid */
      id: string;
      /** Format: uri */
      url: string;
      width: number;
      height: number;
    };
    PublicPropertySummary: {
      /** Format: uuid */
      id: string;
      /** @description True for explicitly seeded illustrative demo inventory. */
      isDemo: boolean;
      title: string;
      titleAr: string | null;
      /** @enum {string} */
      purpose: "sale" | "rent";
      /** @enum {string} */
      type: "apartment" | "villa" | "townhouse" | "penthouse";
      priceFils: number;
      city: string;
      community: string;
      bedrooms: number;
      bathrooms: number;
      /** @description Positive sqft decimal, at most 1000000, at most two decimal places. Responses always use two decimal places. */
      areaSqft: string;
      coverPhoto: components["schemas"]["Photo"];
    };
  };
  responses: {
    /** @description Client portal request failed. */
    BusinessError: {
      headers: {
        /** @description These responses must not be cached. */
        "Cache-Control"?: "no-store";
        [name: string]: unknown;
      };
      content: {
        "application/json": components["schemas"]["ClientPortalError"];
      };
    };
    /** @description Too many attempts or mail submissions. */
    BusinessRateLimit: {
      headers: {
        /** @description These responses must not be cached. */
        "Cache-Control"?: "no-store";
        /** @description Seconds before another attempt. */
        "Retry-After"?: number;
        [name: string]: unknown;
      };
      content: {
        "application/json": components["schemas"]["ClientPortalError"];
      };
    };
    /** @description Native authentication request failed. */
    NativeError: {
      headers: {
        /** @description These responses must not be cached. */
        "Cache-Control"?: "no-store";
        [name: string]: unknown;
      };
      content: {
        "application/json": components["schemas"]["ClientAuthError"];
      };
    };
    /** @description Too many attempts or mail submissions. */
    NativeRateLimit: {
      headers: {
        /** @description These responses must not be cached. */
        "Cache-Control"?: "no-store";
        /** @description Seconds before another attempt. */
        "Retry-After"?: number;
        [name: string]: unknown;
      };
      content: {
        "application/json": components["schemas"]["ClientAuthError"];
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
  getClientPortalAvailability: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Read whether the portal is enabled */
      200: {
        headers: {
          /** @description These responses must not be cached. */
          "Cache-Control"?: "no-store";
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ClientPortalAvailability"];
        };
      };
    };
  };
  listClientSavedProperties: {
    parameters: {
      query?: {
        page?: number;
        pageSize?: number;
      };
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description List the current client’s saved properties */
      200: {
        headers: {
          /** @description These responses must not be cached. */
          "Cache-Control"?: "no-store";
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ClientSavedPropertyPage"];
        };
      };
      401: components["responses"]["BusinessError"];
      403: components["responses"]["BusinessError"];
      422: components["responses"]["BusinessError"];
      500: components["responses"]["BusinessError"];
    };
  };
  getClientSavedPropertyIds: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Up to 200 saved IDs in ascending order */
      200: {
        headers: {
          "Cache-Control"?: "no-store";
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ClientSavedPropertyIds"];
        };
      };
      401: components["responses"]["BusinessError"];
      403: components["responses"]["BusinessError"];
      422: components["responses"]["BusinessError"];
      500: components["responses"]["BusinessError"];
    };
  };
  saveClientProperty: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        propertyId: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Save an available published property */
      200: {
        headers: {
          /** @description These responses must not be cached. */
          "Cache-Control"?: "no-store";
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ClientSavedState"];
        };
      };
      401: components["responses"]["BusinessError"];
      403: components["responses"]["BusinessError"];
      404: components["responses"]["BusinessError"];
      409: components["responses"]["BusinessError"];
      422: components["responses"]["BusinessError"];
      500: components["responses"]["BusinessError"];
    };
  };
  removeClientSavedProperty: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        propertyId: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Request completed. */
      204: {
        headers: {
          /** @description These responses must not be cached. */
          "Cache-Control"?: "no-store";
          [name: string]: unknown;
        };
        content?: never;
      };
      401: components["responses"]["BusinessError"];
      403: components["responses"]["BusinessError"];
      422: components["responses"]["BusinessError"];
      500: components["responses"]["BusinessError"];
    };
  };
  listClientViewings: {
    parameters: {
      query?: {
        scope?: "upcoming" | "history";
        page?: number;
        pageSize?: number;
      };
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description List the current client’s linked viewing appointments */
      200: {
        headers: {
          /** @description These responses must not be cached. */
          "Cache-Control"?: "no-store";
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ClientViewingPage"];
        };
      };
      401: components["responses"]["BusinessError"];
      403: components["responses"]["BusinessError"];
      422: components["responses"]["BusinessError"];
      500: components["responses"]["BusinessError"];
    };
  };
  acceptClientInvitation: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["ClientInvitationToken"];
      };
    };
    responses: {
      /** @description Accept an invitation as its verified recipient */
      200: {
        headers: {
          /** @description These responses must not be cached. */
          "Cache-Control"?: "no-store";
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ClientInvitationAccepted"];
        };
      };
      400: components["responses"]["BusinessError"];
      401: components["responses"]["BusinessError"];
      403: components["responses"]["BusinessError"];
      409: components["responses"]["BusinessError"];
      413: components["responses"]["BusinessError"];
      415: components["responses"]["BusinessError"];
      422: components["responses"]["BusinessError"];
      500: components["responses"]["BusinessError"];
    };
  };
  getLeadClientPortalStatus: {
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
      /** @description Read current staff-visible invitation and link status */
      200: {
        headers: {
          /** @description These responses must not be cached. */
          "Cache-Control"?: "no-store";
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ClientPortalStatus"];
        };
      };
      401: components["responses"]["BusinessError"];
      403: components["responses"]["BusinessError"];
      404: components["responses"]["BusinessError"];
      422: components["responses"]["BusinessError"];
      500: components["responses"]["BusinessError"];
    };
  };
  issueLeadClientInvitation: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        leadId: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["ClientInvitationInput"];
      };
    };
    responses: {
      /** @description Submit an invitation to the current lead email */
      201: {
        headers: {
          /** @description These responses must not be cached. */
          "Cache-Control"?: "no-store";
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ClientInvitationSubmitted"];
        };
      };
      400: components["responses"]["BusinessError"];
      401: components["responses"]["BusinessError"];
      403: components["responses"]["BusinessError"];
      404: components["responses"]["BusinessError"];
      409: components["responses"]["BusinessError"];
      413: components["responses"]["BusinessError"];
      415: components["responses"]["BusinessError"];
      422: components["responses"]["BusinessError"];
      429: components["responses"]["BusinessRateLimit"];
      500: components["responses"]["BusinessError"];
      503: components["responses"]["BusinessError"];
    };
  };
  revokeLeadClientInvitation: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        leadId: string;
        invitationId: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Request completed. */
      204: {
        headers: {
          /** @description These responses must not be cached. */
          "Cache-Control"?: "no-store";
          [name: string]: unknown;
        };
        content?: never;
      };
      401: components["responses"]["BusinessError"];
      403: components["responses"]["BusinessError"];
      404: components["responses"]["BusinessError"];
      422: components["responses"]["BusinessError"];
      500: components["responses"]["BusinessError"];
    };
  };
  unlinkLeadClient: {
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
      /** @description Request completed. */
      204: {
        headers: {
          /** @description These responses must not be cached. */
          "Cache-Control"?: "no-store";
          [name: string]: unknown;
        };
        content?: never;
      };
      401: components["responses"]["BusinessError"];
      403: components["responses"]["BusinessError"];
      404: components["responses"]["BusinessError"];
      422: components["responses"]["BusinessError"];
      500: components["responses"]["BusinessError"];
    };
  };
  signUpClient: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["ClientSignupInput"];
      };
    };
    responses: {
      /** @description Register a client and submit verification mail */
      200: {
        headers: {
          /** @description These responses must not be cached. */
          "Cache-Control"?: "no-store";
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ClientAuthAcknowledgement"];
        };
      };
      400: components["responses"]["NativeError"];
      401: components["responses"]["NativeError"];
      403: components["responses"]["NativeError"];
      413: components["responses"]["NativeError"];
      415: components["responses"]["NativeError"];
      422: components["responses"]["NativeError"];
      429: components["responses"]["NativeRateLimit"];
      500: components["responses"]["NativeError"];
    };
  };
  signInClient: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["ClientSigninInput"];
      };
    };
    responses: {
      /** @description Sign in with verified email and password */
      200: {
        headers: {
          /** @description These responses must not be cached. */
          "Cache-Control"?: "no-store";
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ClientSigninResult"];
        };
      };
      400: components["responses"]["NativeError"];
      401: components["responses"]["NativeError"];
      403: components["responses"]["NativeError"];
      413: components["responses"]["NativeError"];
      415: components["responses"]["NativeError"];
      422: components["responses"]["NativeError"];
      429: components["responses"]["NativeRateLimit"];
      500: components["responses"]["NativeError"];
    };
  };
  signOutClient: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: {
      content: {
        "application/json": Record<string, never>;
      };
    };
    responses: {
      /** @description Sign out of the client portal */
      200: {
        headers: {
          /** @description These responses must not be cached. */
          "Cache-Control"?: "no-store";
          [name: string]: unknown;
        };
        content: {
          "application/json": {
            /** @constant */
            success: true;
          };
        };
      };
      400: components["responses"]["NativeError"];
      401: components["responses"]["NativeError"];
      403: components["responses"]["NativeError"];
      413: components["responses"]["NativeError"];
      415: components["responses"]["NativeError"];
      422: components["responses"]["NativeError"];
      429: components["responses"]["NativeRateLimit"];
      500: components["responses"]["NativeError"];
    };
  };
  getClientSession: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Read the live client identity or null */
      200: {
        headers: {
          /** @description These responses must not be cached. */
          "Cache-Control"?: "no-store";
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ClientAuthSessionResult"];
        };
      };
      400: components["responses"]["NativeError"];
      401: components["responses"]["NativeError"];
      403: components["responses"]["NativeError"];
      500: components["responses"]["NativeError"];
    };
  };
  sendClientVerification: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["ClientResendInput"];
      };
    };
    responses: {
      /** @description Request a verification email */
      200: {
        headers: {
          /** @description These responses must not be cached. */
          "Cache-Control"?: "no-store";
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ClientAuthAcknowledgement"];
        };
      };
      400: components["responses"]["NativeError"];
      401: components["responses"]["NativeError"];
      403: components["responses"]["NativeError"];
      413: components["responses"]["NativeError"];
      415: components["responses"]["NativeError"];
      422: components["responses"]["NativeError"];
      429: components["responses"]["NativeRateLimit"];
      500: components["responses"]["NativeError"];
    };
  };
  verifyClientEmail: {
    parameters: {
      query: {
        token: string;
        callbackURL?: string;
      };
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Verify a client email without creating a session */
      200: {
        headers: {
          /** @description These responses must not be cached. */
          "Cache-Control"?: "no-store";
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ClientVerifyResult"];
        };
      };
      /** @description Redirect to the explicitly allowlisted verification callback. */
      302: {
        headers: {
          /** @description These responses must not be cached. */
          "Cache-Control"?: "no-store";
          Location?: string;
          [name: string]: unknown;
        };
        content?: never;
      };
      400: components["responses"]["NativeError"];
      401: components["responses"]["NativeError"];
      403: components["responses"]["NativeError"];
      500: components["responses"]["NativeError"];
    };
  };
  requestClientPasswordReset: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["ClientRecoveryInput"];
      };
    };
    responses: {
      /** @description Request a password reset email */
      200: {
        headers: {
          /** @description These responses must not be cached. */
          "Cache-Control"?: "no-store";
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ClientAuthAcknowledgement"];
        };
      };
      400: components["responses"]["NativeError"];
      401: components["responses"]["NativeError"];
      403: components["responses"]["NativeError"];
      413: components["responses"]["NativeError"];
      415: components["responses"]["NativeError"];
      422: components["responses"]["NativeError"];
      429: components["responses"]["NativeRateLimit"];
      500: components["responses"]["NativeError"];
    };
  };
  resetClientPassword: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["ClientResetInput"];
      };
    };
    responses: {
      /** @description Reset the password and revoke client sessions */
      200: {
        headers: {
          /** @description These responses must not be cached. */
          "Cache-Control"?: "no-store";
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ClientAuthAcknowledgement"];
        };
      };
      400: components["responses"]["NativeError"];
      401: components["responses"]["NativeError"];
      403: components["responses"]["NativeError"];
      413: components["responses"]["NativeError"];
      415: components["responses"]["NativeError"];
      422: components["responses"]["NativeError"];
      429: components["responses"]["NativeRateLimit"];
      500: components["responses"]["NativeError"];
    };
  };
}
