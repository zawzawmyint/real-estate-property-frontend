import { renderToReadableStream } from "react-dom/server";
import { expect, it, vi } from "vitest";

const { getDeals, getReport } = vi.hoisted(() => ({
  getDeals: vi.fn(),
  getReport: vi.fn(),
}));

vi.mock("next/navigation", () => ({ useRouter: () => ({}) }));
vi.mock("@/lib/auth/server", () => ({
  requireStaffSession: async () => ({ id: "manager-one", role: "manager" }),
}));
vi.mock("@/features/reports/agent-performance/server", () => ({
  getAgentPerformanceReport: getReport,
}));
vi.mock("@/features/deal-commissions/server", () => ({
  getDealList: getDeals,
}));

import { CommissionListPage } from "@/features/deal-commissions/list-page";

const emptyDeals = {
  items: [],
  total: 0,
  page: 1,
  pageSize: 20,
  summary: {
    agentEntitlementFils: "0",
    paidFils: "0",
    agentOutstandingFils: "0",
    eligiblePayoutFils: "0",
  },
};

async function renderAgentFilter(agentId: string) {
  const stream = await renderToReadableStream(
    await CommissionListPage({ search: { agentId } }),
  );
  await stream.allReady;
  return new Response(stream).text();
}

it("shows the applied inactive agent name from a direct commission URL with no matching deals", async () => {
  getDeals.mockResolvedValueOnce(emptyDeals);
  getReport.mockResolvedValueOnce({
    report: {
      agentOptions: [
        {
          id: "inactive-agent",
          name: "Nadia Former",
          availability: "inactive",
        },
      ],
    },
  });

  const html = await renderAgentFilter("inactive-agent");

  expect(html).toMatch(/<summary[^>]*>Agent[^<]*Nadia Former<\/summary>/);
  expect(html).toContain("No commission records match these filters.");
});

it("uses the deal snapshot name when a filtered row already identifies the agent", async () => {
  getReport.mockClear();
  getDeals.mockResolvedValueOnce({
    ...emptyDeals,
    items: [
      {
        id: "deal-one",
        property: { title: "Marina apartment" },
        agent: { id: "recorded-agent", name: "Nabil Recorded" },
        purpose: "sale",
        closedOn: "2025-01-02",
        commissionFils: 10000,
        collectionStatus: "not_received",
        paymentStatus: "awaiting_collection",
        agentEntitlementFils: 5000,
        agentOutstandingFils: 5000,
      },
    ],
    total: 1,
  });

  const html = await renderAgentFilter("recorded-agent");

  expect(html).toMatch(/<summary[^>]*>Agent[^<]*Nabil Recorded<\/summary>/);
  expect(getReport).not.toHaveBeenCalled();
});

it("shows the exact applied ID when the agent lookup is unavailable", async () => {
  getDeals.mockResolvedValueOnce(emptyDeals);
  getReport.mockRejectedValueOnce(new Error("Staff lookup unavailable"));

  const html = await renderAgentFilter("unknown-agent");

  expect(html).toMatch(/<summary[^>]*>Agent[^<]*unknown-agent<\/summary>/);
});
