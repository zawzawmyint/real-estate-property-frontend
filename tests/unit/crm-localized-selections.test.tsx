import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";
import type { LeadDetail } from "@/features/leads/data/types";

const boundary = vi.hoisted(() => ({
  locale: "ar" as "en" | "ar",
  lead: vi.fn(),
  property: vi.fn(),
}));
vi.mock("@/lib/auth/server", () => ({ requireStaffSession: vi.fn() }));
vi.mock("@/features/leads/data/server", () => ({
  getStaffLead: boundary.lead,
}));
vi.mock("@/lib/api/server", () => ({ getStaffProperty: boundary.property }));
vi.mock("@/features/viewings/data/actions", () => ({ createViewing: vi.fn() }));
vi.mock("@/i18n/locale-navigation-guard", () => ({
  useLocaleNavigationGuard: vi.fn(),
}));
vi.mock("@/i18n/crm-copy", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/i18n/crm-copy")>();
  return { ...actual, useCrmCopy: () => actual.createCrmCopy(boundary.locale) };
});

import NewViewingPage from "@/app/[locale]/(staff)/crm/viewings/new/page";
import { ReportAgentFilter } from "@/features/reports/agent-performance/report-controls";

const leadId = "12b7aaf0-bd6b-4d07-a2e3-a657148c13e7";
const lead = {
  id: leadId,
  name: "Customer",
  stage: "new",
  assignedAgent: { id: "agent", name: "Agent", available: true },
  property: { id: "property", title: "Historical title" },
} as LeadDetail;

beforeEach(() => {
  boundary.locale = "ar";
  boundary.lead.mockResolvedValue(lead);
});

it.each([
  ["ar", "شقة مطلة على البحر", "شقة مطلة على البحر", "ar", "rtl"],
  ["ar", null, "Current English title", "en", "ltr"],
  ["en", "شقة مطلة على البحر", "Current English title", "en", "ltr"],
] as const)(
  "renders live preselection and booking summary with explicit content language (%s, %s)",
  async (locale, titleAr, text, lang, dir) => {
    boundary.locale = locale;
    boundary.property.mockResolvedValue({
      id: "property",
      title: "Current English title",
      titleAr,
      publishingState: "published",
      availability: "available",
    });
    const html = renderToStaticMarkup(
      await NewViewingPage({ searchParams: Promise.resolve({ leadId }) }),
    );

    expect(html).toMatch(
      new RegExp(
        `<span[^>]*lang="${lang}"[^>]*dir="${dir}"[^>]*>${text}</span>`,
      ),
    );
    expect(html).toMatch(
      new RegExp(`<dd[^>]*lang="${lang}"[^>]*dir="${dir}"[^>]*>${text}</dd>`),
    );
    expect(html).not.toContain("Historical title");
    expect(lead.property?.title).toBe("Historical title");
    expect(boundary.property).toHaveBeenLastCalledWith("property");
  },
);

it.each([
  ["ar", "غير نشط", "وكيل سابق"],
  ["en", "Inactive", "Former agent"],
] as const)(
  "localizes report agent availability in %s",
  (locale, inactive, former) => {
    boundary.locale = locale;
    const html = renderToStaticMarkup(
      createElement(ReportAgentFilter, {
        options: [
          { id: "active", name: "Active Person", availability: "active" },
          { id: "inactive", name: "Inactive Person", availability: "inactive" },
          { id: "former", name: "Former Person", availability: "former" },
        ],
      }),
    );

    expect(html).toContain(`>Inactive Person (${inactive})</option>`);
    expect(html).toContain(`>Former Person (${former})</option>`);
    expect(html).toContain('value="active">Active Person</option>');
  },
);
