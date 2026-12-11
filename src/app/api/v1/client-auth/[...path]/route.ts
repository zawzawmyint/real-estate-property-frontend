import { type NextRequest } from "next/server";
import { getBackendOrigin } from "@/lib/api/server";
import { inquiryRelayHeaders } from "@/features/leads/data/inquiry-relay";

const allowed = new Map([
  ["sign-up/email", "POST"],
  ["sign-in/email", "POST"],
  ["sign-out", "POST"],
  ["get-session", "GET"],
  ["send-verification-email", "POST"],
  ["verify-email", "GET"],
  ["request-password-reset", "POST"],
  ["reset-password", "POST"],
]);
const maxBytes = 16 * 1024;
function error(status: number, code: string) {
  return Response.json(
    { code, message: "Account request unavailable." },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}
async function boundedBody(request: NextRequest) {
  const reader = request.body?.getReader();
  if (!reader) return undefined;
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel();
        throw new RangeError();
      }
      chunks.push(value);
    }
    return size ? Buffer.concat(chunks) : undefined;
  } finally {
    reader.releaseLock();
  }
}
async function proxy(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> },
) {
  const path = (await context.params).path.join("/");
  if (allowed.get(path) !== request.method) return error(404, "NOT_FOUND");
  const incoming = request.headers;
  const origin = incoming.get("origin");
  const headers = new Headers({ Accept: "application/json" });
  if (request.method === "POST") {
    try {
      if (
        !origin ||
        !/^https?:\/\//.test(origin) ||
        new URL(origin).origin !== origin ||
        new URL(origin).host !== incoming.get("host")
      )
        return error(403, "INVALID_ORIGIN");
    } catch {
      return error(403, "INVALID_ORIGIN");
    }
    headers.set("Origin", origin);
    const type = incoming.get("content-type");
    if (type) headers.set("Content-Type", type);
  }
  const cookieName =
    process.env.NODE_ENV === "production"
      ? "__Host-agency.client.session"
      : "agency.client.session";
  const cookie = request.cookies.get(cookieName);
  if (cookie) headers.set("Cookie", cookieName + "=" + cookie.value);
  if (
    (path === "sign-up/email" || path === "sign-in/email") &&
    (process.env.NODE_ENV === "production" ||
      process.env.INQUIRY_TRUSTED_CLIENT_HEADER)
  ) {
    try {
      for (const [key, value] of Object.entries(inquiryRelayHeaders(incoming)))
        headers.set(key, value);
    } catch {
      return error(503, "RELAY_UNAVAILABLE");
    }
  }
  try {
    if (Number(incoming.get("content-length")) > maxBytes)
      return error(413, "PAYLOAD_TOO_LARGE");
    const response = await fetch(
      getBackendOrigin() +
        "/api/v1/client-auth/" +
        path +
        request.nextUrl.search,
      {
        method: request.method,
        headers,
        cache: "no-store",
        redirect: "manual",
        signal: AbortSignal.timeout(15000),
        body:
          request.method === "POST" ? await boundedBody(request) : undefined,
      },
    );
    const out = new Headers({
      "Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer",
    });
    if (response.status >= 300 && response.status < 400) {
      // Only the native verifier can redirect, back to the fixed verification page.
      const requestedCallback = request.nextUrl.searchParams.get("callbackURL");
      const location = response.headers.get("location");
      if (
        path !== "verify-email" ||
        !location ||
        !requestedCallback ||
        !URL.canParse(requestedCallback)
      )
        return error(502, "INVALID_CALLBACK");
      // Express accepts exactly APP_ORIGIN + this path. Next's bind origin may be private.
      const callback = new URL(requestedCallback);
      if (
        !["https:", "http:"].includes(callback.protocol) ||
        requestedCallback !== callback.origin + "/portal/verify-email" ||
        callback.host !== incoming.get("host")
      )
        return error(502, "INVALID_CALLBACK");
      const target = new URL(location, callback);
      const nativeError = target.searchParams.get("error");
      if (
        target.origin !== callback.origin ||
        target.pathname !== callback.pathname ||
        target.username ||
        target.password ||
        target.hash ||
        (target.searchParams.size > 0 &&
          (target.searchParams.size !== 1 ||
            !nativeError ||
            !/^[a-z0-9_-]{1,80}$/i.test(nativeError)))
      )
        return error(502, "INVALID_CALLBACK");
      out.set("Location", target.href);
    }
    for (const key of ["content-type", "retry-after"]) {
      const value = response.headers.get(key);
      if (value) out.set(key, value);
    }
    for (const value of response.headers.getSetCookie())
      if (value.startsWith(cookieName + "=")) out.append("Set-Cookie", value);
    return new Response(response.body, {
      status: response.status,
      headers: out,
    });
  } catch (e) {
    return e instanceof RangeError
      ? error(413, "PAYLOAD_TOO_LARGE")
      : error(503, "SERVICE_UNAVAILABLE");
  }
}
export { proxy as GET, proxy as POST };
