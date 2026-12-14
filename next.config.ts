import createNextIntlPlugin from "next-intl/plugin";
import type { NextConfig } from "next";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { parseApiOrigin } from "./src/lib/env";

const apiOrigin = parseApiOrigin(process.env.API_URL);
const nextConfig: NextConfig = {
  turbopack: { root: dirname(fileURLToPath(import.meta.url)) },
  poweredByHeader: false,
  devIndicators: false,
  logging: {
    // Native verification uses a query token; invitation confirmation passes a token to a Server Action.
    incomingRequests: { ignore: [/\/api\/v1\/client-auth\/verify-email/] },
    serverFunctions: false,
  },
  ...(process.env.E2E_TEST_RUN === "1"
    ? {
        // Keep warmed routes compiled throughout long serial browser runs.
        onDemandEntries: {
          maxInactiveAge: 60 * 60 * 1000,
          pagesBufferLength: 64,
        },
      }
    : {}),
  experimental: { serverActions: { bodySizeLimit: "6mb" } },
  async rewrites() {
    return [
      {
        source:
          "/api/v1/:path((?!(?:client-auth|client/documents|staff/leads/[^/]+/documents)(?:/|$)).*)",
        destination: `${apiOrigin}/api/v1/:path`,
      },
    ];
  },
};
export default createNextIntlPlugin("./src/i18n/request.ts")(nextConfig);
