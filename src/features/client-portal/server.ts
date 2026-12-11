import { getLocale } from "next-intl/server";
import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "@/i18n/navigation";
import { z } from "zod";
import { getBackendOrigin, getStaffRequestHeaders } from "@/lib/api/server";
import type { SavedIds, SavedPage, ViewingPage, LinkStatus } from "./types";

export class PortalError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
  ) {
    super("The portal service could not complete the request.");
  }
}
export async function portalRequest<T>(path: string, init: RequestInit = {}) {
  const response = await fetch(getBackendOrigin() + "/api/v1/" + path, {
    ...init,
    cache: "no-store",
    redirect: "error",
    signal: init.signal ?? AbortSignal.timeout(12000),
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new PortalError(
      response.status,
      typeof body?.error?.code === "string"
        ? body.error.code
        : "SERVICE_UNAVAILABLE",
    );
  }
  return (response.status === 204 ? undefined : await response.json()) as T;
}
export const portalAvailability = cache(async () => {
  try {
    const { enabled } = await portalRequest<{ enabled: boolean }>(
      "public/client-portal",
      { signal: AbortSignal.timeout(1500) },
    );
    return typeof enabled === "boolean" ? enabled : null;
  } catch {
    return null;
  }
});
export async function portalEnabled() {
  return (await portalAvailability()) === true;
}
export async function clientCookie(): Promise<Record<string, string>> {
  const name =
    process.env.NODE_ENV === "production"
      ? "__Host-agency.client.session"
      : "agency.client.session";
  const value = (await cookies()).get(name)?.value;
  return value ? { Cookie: name + "=" + value } : {};
}
export const getClientSession = cache(async () => {
  const headers = await clientCookie();
  if (!headers.Cookie) return null;
  const body = await portalRequest<unknown>("client-auth/get-session", {
    headers,
  });
  if (body === null) return null;
  const session = z
    .object({
      user: z.object({
        id: z.string().min(1),
        name: z.string(),
        email: z.email(),
        emailVerified: z.boolean(),
      }),
      session: z.object({ expiresAt: z.string() }),
    })
    .parse(body);
  return session.user.emailVerified &&
    Date.parse(session.session.expiresAt) > Date.now()
    ? session.user
    : null;
});
export async function requireClient(returnPath: string) {
  const client = await getClientSession();
  if (!client)
    return redirect({
      href: "/portal/login?returnTo=" + encodeURIComponent(returnPath),
      locale: await getLocale(),
    });
  return client;
}
export async function getSaves(page: number, pageSize = 20) {
  return portalRequest<SavedPage>(
    `client/saved-properties?page=${page}&pageSize=${pageSize}`,
    { headers: await clientCookie() },
  );
}
export async function getViewings(scope: "upcoming" | "history", page: number) {
  return portalRequest<ViewingPage>(
    `client/viewings?scope=${scope}&page=${page}`,
    { headers: await clientCookie() },
  );
}
export async function getLinkStatus(leadId: string) {
  return portalRequest<LinkStatus>(
    "staff/leads/" + encodeURIComponent(leadId) + "/client-portal",
    { headers: await getStaffRequestHeaders() },
  );
}
export async function getLeadPortalState(id: string) {
  if (!(await portalEnabled())) return false as const;
  return getLinkStatus(id).catch(() => null);
}
export async function getSavedIds() {
  const auth = await clientCookie();
  if (!auth.Cookie) return null;
  try {
    const response = await portalRequest<SavedIds>(
      "client/saved-properties/state",
      { headers: auth },
    );
    return new Set(z.array(z.uuid()).max(200).parse(response.propertyIds));
  } catch (error) {
    if (error instanceof PortalError && [401, 403].includes(error.status))
      return null;
    throw error;
  }
}
export const publicSaveState = cache(async () => {
  if (!(await portalEnabled())) return { kind: "disabled" } as const;
  let clientId: string | null = null;
  try {
    const client = await getClientSession();
    if (!client) return { kind: "guest" } as const;
    clientId = client.id;
    const ids = await getSavedIds();
    return ids
      ? ({ kind: "client", ids, clientId } as const)
      : ({ kind: "guest" } as const);
  } catch {
    return { kind: "unavailable", clientId } as const;
  }
});
