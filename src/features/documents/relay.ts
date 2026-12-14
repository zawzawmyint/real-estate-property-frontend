import "server-only";
import { z } from "zod";
import { getBackendOrigin } from "@/lib/api/server";
import { base, maxBytes } from "./model";
import { documentAuth, documentsEnabled, validOrigin } from "./server";

const privateHeaders = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
  "Cross-Origin-Resource-Policy": "same-origin",
};
function empty(status: number) {
  return new Response(null, { status, headers: privateHeaders });
}
const uuid = (id: string) => z.uuid().safeParse(id).success;
export async function relay(request: Request, path: string[], leadId?: string) {
  const staff = leadId !== undefined;
  const [collection = "", id = "", action, fileId = ""] = path;
  if (staff && !uuid(leadId)) return empty(404);
  const headers = new Headers();
  const url = new URL(request.url);
  const uploading = request.method === "POST";
  if (uploading) {
    const store = staff ? "records" : "library";
    const valid =
      (path.length === 1 && collection === store) ||
      (path.length === 3 &&
        uuid(id) &&
        ((collection === store && action === "versions") ||
          (collection === "requests" &&
            action === (staff ? "submission" : "submit"))));
    if (!valid || url.search) return empty(404);
    const origin = validOrigin(request.headers);
    if (!origin) return empty(403);
    const key = request.headers.get("Idempotency-Key") ?? "";
    if (!uuid(key)) return empty(400);
    const type = request.headers.get("content-type") ?? "";
    if (
      !/^multipart\/form-data;\s*boundary=(?:"[\w.-]{1,70}"|[\w.-]{1,70})$/i.test(
        type,
      )
    )
      return empty(415);
    const length = Number(request.headers.get("content-length"));
    if (!request.body || !Number.isSafeInteger(length) || length < 1)
      return empty(411);
    if (length > maxBytes + 64 * 1024) return empty(413);
    headers.set("Origin", origin);
    headers.set("Idempotency-Key", key);
    headers.set("Content-Type", type);
    headers.set("Content-Length", String(length));
  } else {
    const mode = url.searchParams.get("mode");
    if (
      request.method !== "GET" ||
      path.length !== 4 ||
      !uuid(id) ||
      action !== "files" ||
      !uuid(fileId) ||
      !(
        staff ? ["requests", "records"] : ["requests", "library", "shared"]
      ).includes(collection) ||
      url.searchParams.size !== 1 ||
      (mode !== "preview" && mode !== "download")
    )
      return empty(404);
    if (
      request.headers.has("sec-fetch-site") &&
      request.headers.get("sec-fetch-site") !== "same-origin"
    )
      return empty(403);
  }
  try {
    if (!(await documentsEnabled())) return empty(404);
    const actor = request.headers.get("X-Document-Actor");
    if (uploading && !actor) return empty(401);
    const auth = await documentAuth(leadId, actor ?? undefined);
    if (!auth) return empty(401);
    headers.set("Cookie", auth.Cookie!);
    const init: RequestInit & { duplex?: "half" } = {
      method: request.method,
      headers,
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(120000)]),
      redirect: "error",
      cache: "no-store",
    };
    if (uploading) {
      init.body = request.body;
      init.duplex = "half";
    }
    const response = await fetch(
      getBackendOrigin() +
        "/api/v1/" +
        base(leadId) +
        "/" +
        path.join("/") +
        url.search,
      init,
    );
    const outgoing = new Headers(privateHeaders);
    if (response.headers.has("retry-after"))
      outgoing.set("Retry-After", response.headers.get("retry-after")!);
    if (uploading || !response.ok) {
      await response.body?.cancel();
      return new Response(null, { headers: outgoing, status: response.status });
    }
    const type = response.headers.get("content-type")?.split(";")[0];
    if (
      !type ||
      !["application/pdf", "image/jpeg", "image/png"].includes(type) ||
      (url.searchParams.get("mode") === "preview" && type === "application/pdf")
    ) {
      await response.body?.cancel();
      return empty(415);
    }
    for (const name of [
      "content-type",
      "content-length",
      "content-disposition",
    ]) {
      const value = response.headers.get(name);
      if (value) outgoing.set(name, value);
    }
    outgoing.set("Content-Security-Policy", "default-src 'none'; sandbox");
    return new Response(response.body, { headers: outgoing });
  } catch {
    return empty(502);
  }
}
