import { describe, expect, it, vi } from "vitest";
import { createLocaleGuard } from "@/i18n/guard-state";
import { normalizeNumericInput } from "@/i18n/numbers";
import {
  hasUncapturedSecret,
  switchDestination,
} from "@/i18n/locale-preference";

describe("language switching", () => {
  it("keeps each active owner's registration independent", async () => {
    const guard = createLocaleGuard(),
      dirty = Symbol(),
      pending = Symbol();
    guard.register(dirty, { dirty: true });
    guard.register(pending, { pending: true });
    const confirm = vi.fn(() => true),
      navigate = vi.fn();
    expect(await guard.request(confirm, navigate)).toBe(false);
    guard.remove(dirty);
    expect(await guard.request(confirm, navigate)).toBe(false);
    guard.remove(pending);
    expect(await guard.request(confirm, navigate)).toBe(true);
    expect(confirm).not.toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledOnce();
  });
  it("asks once and rechecks other owners after discard", async () => {
    const guard = createLocaleGuard();
    guard.register(Symbol(), { dirty: true });
    guard.register(Symbol(), { dirty: true });
    const confirm = vi.fn(async () => {
      guard.register(Symbol(), { uncertain: true });
      return true;
    });
    const navigate = vi.fn();
    expect(await guard.request(confirm, navigate)).toBe(false);
    expect(confirm).toHaveBeenCalledOnce();
    expect(navigate).not.toHaveBeenCalled();
  });
  it("does not navigate when cancelled or when a confirmation is initializing", async () => {
    const guard = createLocaleGuard(),
      owner = Symbol();
    const navigate = vi.fn();
    guard.register(owner, { dirty: true });
    expect(await guard.request(() => false, navigate)).toBe(false);
    guard.register(owner, { sensitiveToken: true });
    expect(await guard.request(() => true, navigate)).toBe(false);
    expect(navigate).not.toHaveBeenCalled();
  });
  it("retains approved query and anchor state only", () => {
    expect(
      switchDestination(
        new URL(
          "https://example.test/properties?page=2&purpose=sale&token=private#gallery",
        ),
        "ar",
      ),
    ).toBe("/ar/properties?page=2&purpose=sale#gallery");
    expect(
      switchDestination(
        new URL("https://example.test/ar/portal/reset-password#token=private"),
        "en",
      ),
    ).toBe("/portal/reset-password");
  });
  it("preserves viewing-history scope across languages", () => {
    expect(
      switchDestination(
        new URL("https://example.test/portal/viewings?scope=history&page=2"),
        "ar",
      ),
    ).toBe("/ar/portal/viewings?scope=history&page=2");
  });
  it("protects an uncaptured secret even without a mounted confirmation form", () => {
    expect(
      hasUncapturedSecret(
        new URL(
          "https://example.test/ar/portal/invitations/accept#token=secret",
        ),
      ),
    ).toBe(true);
    expect(
      hasUncapturedSecret(
        new URL("https://example.test/portal/reset-password#token=secret"),
      ),
    ).toBe(true);
    expect(
      hasUncapturedSecret(
        new URL("https://example.test/portal/reset-password"),
      ),
    ).toBe(false);
    expect(
      hasUncapturedSecret(new URL("https://example.test/properties#gallery")),
    ).toBe(false);
  });
  it("normalizes Arabic and Persian digits without accepting grouping", () => {
    expect(normalizeNumericInput("٠١٢٣٤٥٦٧٨٩٫۱۲")).toBe("0123456789.12");
    expect(normalizeNumericInput("۱٬۰۰۰")).toBe("1٬000");
  });
});
