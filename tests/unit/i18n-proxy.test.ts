import { describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import proxy from "@/proxy";
// The app policy precedes next-intl. Browser tests cover the composed middleware.
vi.mock("next-intl/middleware", () => ({
  default: () => () => new Response(),
}));
function visit(
  path: string,
  cookie?: string,
  extra: Record<string, string> = {},
) {
  const headers = new Headers(extra);
  if (cookie) headers.set("Cookie", "NEXT_LOCALE=" + cookie);
  return proxy(new NextRequest("https://example.test" + path, { headers }));
}
describe("locale entry routing", () => {
  for (const path of [
    "/portal/verify-email",
    "/portal/reset-password",
    "/portal/invitations/accept",
  ]) {
    it("uses the original preference before " + path, () => {
      const response = visit(path, "ar");
      expect(response.status).toBe(307);
      expect(response.headers.get("location")).toBe(
        "https://example.test/ar" + path,
      );
      expect(response.headers.has("set-cookie")).toBe(false);
      for (const cookie of ["en", "invalid", undefined]) {
        const english = visit(path, cookie);
        expect(english.headers.has("location")).toBe(false);
        expect(english.headers.has("set-cookie")).toBe(false);
      }
    });
  }
  it("remembers explicit English aliases without mutating from prefetch", () => {
    const actual = visit("/en/properties?page=2", "ar", {
      "sec-fetch-mode": "navigate",
      "sec-fetch-dest": "document",
    });
    expect(actual.headers.get("location")).toBe(
      "https://example.test/properties?page=2",
    );
    expect(actual.cookies.get("NEXT_LOCALE")?.value).toBe("en");
    for (const headers of [
      { "next-router-prefetch": "1" },
      { "sec-purpose": "prefetch" },
      { rsc: "1" },
    ] as Record<string, string>[]) {
      expect(
        visit("/en/properties", "ar", headers).headers.has("set-cookie"),
      ).toBe(false);
    }
  });
  it("honors a root preference and keeps deep links authoritative", () => {
    expect(visit("/", "ar").headers.get("location")).toBe(
      "https://example.test/ar",
    );
    const page = visit("/properties", "ar");
    expect(page.headers.get("location")).toBeNull();
    expect(page.headers.get("set-cookie")).toBeNull();
  });
});
