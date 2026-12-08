"use client";
import { createAuthClient } from "better-auth/react";
export const portalAuth = createAuthClient({
  basePath: "/api/v1/client-auth",
  fetchOptions: { credentials: "same-origin", retry: 0 },
});
