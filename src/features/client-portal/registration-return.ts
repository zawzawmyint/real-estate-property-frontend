import { accountHome, safePortalReturn } from "./input";

const name = "agency.portal.return";
export function registrationReturn(cookie: string) {
  const raw = cookie
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(name + "="))
    ?.slice(name.length + 1);
  return safePortalReturn(raw);
}
export function rememberRegistrationReturn(value?: string) {
  const path = safePortalReturn(value);
  // A verified account still needs to sign in and explicitly confirm its original save.
  const security = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie =
    name + "=; Path=/portal; SameSite=Lax; Max-Age=0" + security;
  document.cookie =
    name +
    "=" +
    (path === accountHome ? "" : path) +
    "; Path=/; SameSite=Lax; Max-Age=" +
    (path === accountHome ? "0" : "3600") +
    security;
}
