import { describe, expect, it } from "vitest";
import { registrationReturn } from "@/features/client-portal/registration-return";
import {
  safePortalReturn,
  invitationToken,
  authSchema,
  viewingTime,
} from "@/features/client-portal/input";

describe("client account boundaries", () => {
  it("accepts only allowlisted paths from the short-lived navigation cookie", () => {
    expect(
      registrationReturn("theme=light; agency.portal.return=/properties"),
    ).toBe("/properties");
    expect(registrationReturn("agency.portal.return=//remote.example")).toBe(
      "/portal/saved-properties",
    );
    expect(
      registrationReturn(
        "agency.portal.return=/portal/invitations/accept#token=private",
      ),
    ).toBe("/portal/saved-properties");
  });
  it("returns only fixed account screens or public property paths", () => {
    const listing = "/properties/12345678-1234-4123-8123-123456789abc";
    expect(safePortalReturn(listing)).toBe(listing);
    for (const invalid of [
      "/crm",
      "//remote.example",
      "/properties/../crm",
      "/portal/login",
      "/portal/invitations/accept#token=secret",
      "/\\\\remote.example",
      "https://remote.example",
    ]) {
      expect(safePortalReturn(invalid)).toBe("/portal/saved-properties");
    }
  });
  it("extracts a single bounded opaque invitation", () => {
    const token = "a".repeat(43);
    expect(invitationToken("#token=" + token)).toBe(token);
    for (const value of [
      "#token=a",
      "#token=" + token + "&token=" + token,
      "#token=" + "a".repeat(513),
    ])
      expect(invitationToken(value)).toBeNull();
  });
  it("normalizes email and preserves password whitespace", () => {
    const result = authSchema("register").parse({
      name: " Ada ",
      email: " Ada@Example.COM ",
      password: "  original  ",
    });
    expect(result).toMatchObject({
      name: "Ada",
      email: "ada@example.com",
      password: "  original  ",
    });
  });
  it("uses the Dubai calendar date across midnight UTC", () => {
    expect(viewingTime("2026-01-01T21:00:00Z", "2026-01-01T21:30:00Z")).toMatch(
      /2 Jan 2026/,
    );
  });
});
