import "server-only";
import { cache } from "react";
import { getStaffRequestHeaders } from "@/lib/api/server";
import { getStaffSession } from "@/lib/auth/server";
import {
  clientCookie,
  getClientSession,
  portalRequest,
  PortalError,
} from "@/features/client-portal/server";
import { base, type Scope, type Snapshot, type ReadResult } from "./model";

export const documentsEnabled = cache(async () => {
  try {
    return (
      (
        await portalRequest<{ enabled: boolean }>("public/documents", {
          signal: AbortSignal.timeout(2500),
        })
      ).enabled === true
    );
  } catch {
    return false;
  }
});

export async function documentAuth(leadId?: string, actorId?: string) {
  const user = leadId ? await getStaffSession() : await getClientSession();
  if (!user || (actorId !== undefined && user.id !== actorId)) return null;
  const auth = leadId ? await getStaffRequestHeaders() : await clientCookie();
  return auth.Cookie ? auth : null;
}

export function validOrigin(headers: Pick<Headers, "get">) {
  const origin = headers.get("origin");
  if (!origin || !/^https?:\/\//.test(origin) || !URL.canParse(origin))
    return null;
  const url = new URL(origin);
  return url.origin === origin && url.host === headers.get("host")
    ? origin
    : null;
}

type List = "requests" | "records" | "library" | "shared";
type Metadata = Omit<Snapshot, List>;
export async function readDocuments({
  actorId,
  leadId,
}: Scope): Promise<ReadResult> {
  try {
    const auth = await documentAuth(leadId, actorId);
    if (!auth) return { data: null, status: 401 };
    const headers = auth;
    async function pages<K extends List>(name: K) {
      const read = (page: number) =>
        portalRequest<{ items: Snapshot[K]; total: number } & Metadata>(
          base(leadId) + "/" + name + "?page=" + page + "&pageSize=50",
          { headers },
        );
      const first = await read(1);
      for (let page = 2; page <= Math.ceil(first.total / 50); page++) {
        const next = await read(page);
        if (
          next.total !== first.total ||
          next.linkRevision !== first.linkRevision
        )
          throw new PortalError(409, "STALE");
        first.items = [...first.items, ...next.items] as Snapshot[K];
      }
      return first;
    }
    const [requests, records, library, shared] = await Promise.all([
      pages("requests"),
      leadId ? pages("records") : null,
      leadId ? null : pages("library"),
      leadId ? null : pages("shared"),
    ]);
    if (records && records.linkRevision !== requests.linkRevision)
      return { data: null, status: 409 };
    const { linkRevision, clientName, writable, verified, required } = requests;
    return {
      status: 200,
      data: {
        linkRevision,
        clientName,
        writable,
        verified,
        required,
        requests: requests.items,
        records: records?.items ?? [],
        eligibleDealId: records?.eligibleDealId,
        library: library?.items ?? [],
        shared: shared?.items ?? [],
      },
    };
  } catch (error) {
    return {
      data: null,
      status: error instanceof PortalError ? error.status : 503,
    };
  }
}
