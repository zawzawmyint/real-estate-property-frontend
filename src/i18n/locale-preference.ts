import type { AppLocale } from "./routing";
export const preferenceCookie = "NEXT_LOCALE";
export const preferenceOptions = {
  path: "/",
  sameSite: "lax" as const,
  maxAge: 31536000,
  secure: process.env.NODE_ENV === "production",
};
const secretEntries = new Set([
  "/portal/verify-email",
  "/portal/reset-password",
  "/portal/invitations/accept",
]);
export function isSecretEntry(pathname: string) {
  return secretEntries.has(
    pathname.replace(/^\/(?:en|ar)(?=\/|$)/, "").replace(/\/$/, ""),
  );
}
export function hasUncapturedSecret(url: URL) {
  return isSecretEntry(url.pathname) && url.hash.length > 1;
}
export function switchPath(pathname: string, locale: AppLocale) {
  const path = pathname.replace(/^\/(?:ar|en)(?=\/|$)/, "") || "/";
  return locale === "en" ? path : path === "/" ? "/ar" : "/ar" + path;
}
const switchQueryKeys = new Set([
  "scope",
  "purpose",
  "type",
  "location",
  "minPriceFils",
  "maxPriceFils",
  "minBedrooms",
  "featured",
  "sort",
  "page",
  "pageSize",
  "q",
  "publishingState",
  "availability",
  "view",
  "stage",
  "temperature",
  "source",
  "agentId",
  "duplicates",
  "status",
  "collectionStatus",
  "paymentStatus",
  "closedFrom",
  "closedTo",
  "from",
  "to",
  "actorId",
  "actorKind",
  "entityType",
  "entityId",
  "action",
  "importId",
  "leadId",
  "date",
  "due",
  "taskStatus",
  "taskDue",
  "taskPage",
]);
export function switchDestination(url: URL, locale: AppLocale) {
  const query = new URLSearchParams();
  for (const [key, value] of url.searchParams) {
    if (
      switchQueryKeys.has(key) ||
      (key === "returnTo" &&
        /^\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]*$/.test(value))
    )
      query.append(key, value);
  }
  const search = query.toString();
  const hash =
    !isSecretEntry(url.pathname) && /^#[a-zA-Z][\w-]{0,127}$/.test(url.hash)
      ? url.hash
      : "";
  return switchPath(url.pathname, locale) + (search ? "?" + search : "") + hash;
}
export function writePreference(locale: AppLocale) {
  document.cookie = `${preferenceCookie}=${locale}; Path=/; Max-Age=${preferenceOptions.maxAge}; SameSite=Lax${preferenceOptions.secure ? "; Secure" : ""}`;
}
