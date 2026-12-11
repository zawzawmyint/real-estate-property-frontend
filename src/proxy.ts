import createMiddleware from "next-intl/middleware";
import { NextRequest, NextResponse } from "next/server";
import { routing } from "./i18n/routing";
import {
  isSecretEntry,
  preferenceCookie,
  preferenceOptions,
  switchPath,
} from "./i18n/locale-preference";
const localize = createMiddleware(routing);
export default function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const remembered = request.cookies.get(preferenceCookie)?.value;
  const alias = /^\/en(?:\/|$)/.test(path);
  if (
    alias ||
    (remembered === "ar" &&
      (path === "/" || (path.startsWith("/portal/") && isSecretEntry(path))))
  ) {
    const url = request.nextUrl.clone();
    url.pathname = switchPath(path, alias ? "en" : "ar");
    const response = NextResponse.redirect(url);
    response.headers.set("Cache-Control", "private, no-store");
    if (
      alias &&
      request.method === "GET" &&
      request.headers.get("sec-fetch-mode") === "navigate" &&
      request.headers.get("sec-fetch-dest") === "document" &&
      !request.headers.has("rsc") &&
      !request.headers.has("next-router-prefetch") &&
      !request.headers.has("next-router-segment-prefetch") &&
      !/prefetch/i.test(
        [
          request.headers.get("purpose"),
          request.headers.get("sec-purpose"),
        ].join(" "),
      )
    ) {
      response.cookies.set(preferenceCookie, "en", preferenceOptions);
    }
    return response;
  }
  const route = path.replace(/^\/ar(?=\/|$)/, "") || "/";
  if (route === "/crm" || route.startsWith("/crm/")) {
    const cookieName =
      process.env.NODE_ENV === "production"
        ? "__Host-agency.session"
        : "agency.session";
    if (!request.cookies.has(cookieName)) {
      const url = request.nextUrl.clone();
      url.pathname = path.startsWith("/ar/") ? "/ar/login" : "/login";
      url.search = "";
      const response = NextResponse.redirect(url);
      response.headers.set("Cache-Control", "private, no-store");
      return response;
    }
  }
  return localize(request);
}
export const config = {
  matcher: "/((?!api(?:/|$)|_next(?:/|$)|uploads(?:/|$)|.*\\..*).*)",
};
