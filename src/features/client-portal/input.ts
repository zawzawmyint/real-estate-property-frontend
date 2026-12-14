import { z } from "zod";

export const accountHome = "/portal/saved-properties";
export function safePortalReturn(value: unknown): string {
  if (typeof value !== "string") return accountHome;
  const path = value.replace(/^\/(?:ar|en)(?=\/|$)/, "") || "/";
  if (
    [
      "/portal",
      accountHome,
      "/portal/viewings",
      "/portal/documents",
      "/properties",
      "/",
    ].includes(path)
  )
    return path;
  const match = /^\/properties\/([^/?#]+)$/.exec(path);
  return match && z.uuid().safeParse(match[1]).success ? path : accountHome;
}
export const tokenSchema = z
  .string()
  .min(32)
  .max(512)
  .regex(/^[A-Za-z0-9_-]+$/);
export function invitationToken(fragment: string) {
  const params = new URLSearchParams(fragment.replace(/^#/, ""));
  const token = tokenSchema.safeParse(params.get("token"));
  return params.size === 1 && token.success ? token.data : null;
}

export type AuthMode =
  "register" | "login" | "forgot-password" | "reset-password" | "verify-email";
type AuthValidation =
  "enterName" | "validEmail" | "minPassword" | "maxPassword" | "enterPassword";
const englishValidation: Record<AuthValidation, string> = {
  enterName: "Enter your name.",
  validEmail: "Enter a valid email address.",
  minPassword: "Use at least 12 characters.",
  maxPassword: "Use at most 128 characters.",
  enterPassword: "Enter your password.",
};
export function authSchema(
  mode: AuthMode,
  t: (key: AuthValidation) => string = (key) => englishValidation[key],
) {
  const text = z.string().optional();
  return z.object({
    name:
      mode === "register"
        ? z.string().trim().min(1, t("enterName")).max(120, t("enterName"))
        : text,
    email:
      mode !== "reset-password"
        ? z
            .string()
            .trim()
            .toLowerCase()
            .max(254, t("validEmail"))
            .pipe(z.email(t("validEmail")))
        : text,
    password:
      mode === "register" || mode === "reset-password"
        ? z.string().min(12, t("minPassword")).max(128, t("maxPassword"))
        : mode === "login"
          ? z.string().min(1, t("enterPassword")).max(128, t("maxPassword"))
          : text,
  });
}
export function viewingTime(start: string, end: string, locale = "en") {
  const formatter = new Intl.DateTimeFormat(
    locale === "ar" ? "ar-AE" : "en-GB",
    {
      calendar: "gregory",
      numberingSystem: "latn",
      timeZone: "Asia/Dubai",
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    },
  );
  return formatter.formatRange(new Date(start), new Date(end));
}
export function portalPage(value: unknown) {
  const page =
    typeof value === "string" && /^\d{1,8}$/.test(value) ? Number(value) : 1;
  return Math.max(1, page);
}
