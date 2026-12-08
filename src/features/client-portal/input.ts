import { z } from "zod";

export const accountHome = "/portal/saved-properties";
export function safePortalReturn(value: unknown): string {
  if (typeof value !== "string") return accountHome;
  if (
    ["/portal", accountHome, "/portal/viewings", "/properties", "/"].includes(
      value,
    )
  )
    return value;
  const match = /^\/properties\/([^/?#]+)$/.exec(value);
  return match && z.uuid().safeParse(match[1]).success ? value : accountHome;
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
export function authSchema(mode: AuthMode) {
  const text = z.string().optional();
  return z.object({
    name:
      mode === "register"
        ? z.string().trim().min(1, "Enter your name.").max(120)
        : text,
    email:
      mode !== "reset-password"
        ? z
            .string()
            .trim()
            .toLowerCase()
            .max(254)
            .pipe(z.email("Enter a valid email address."))
        : text,
    password:
      mode === "register" || mode === "reset-password"
        ? z
            .string()
            .min(12, "Use at least 12 characters.")
            .max(128, "Use at most 128 characters.")
        : mode === "login"
          ? z.string().min(1, "Enter your password.").max(128)
          : text,
  });
}
export function viewingTime(start: string, end: string) {
  const formatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Dubai",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
  return formatter.formatRange(new Date(start), new Date(end));
}
export function portalPage(value: unknown) {
  const page =
    typeof value === "string" && /^\d{1,8}$/.test(value) ? Number(value) : 1;
  return Math.max(1, page);
}
