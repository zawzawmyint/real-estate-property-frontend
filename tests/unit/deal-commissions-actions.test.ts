import { afterEach, beforeEach, expect, it, vi } from "vitest";

const boundary = vi.hoisted(() => ({
  session: vi.fn(),
  headers: vi.fn(),
  staffHeaders: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth/server", () => ({ getStaffSession: boundary.session }));
vi.mock("next/headers", () => ({ headers: boundary.headers }));
vi.mock("@/lib/api/server", () => ({
  getBackendOrigin: () => "http://localhost:4311",
  getStaffRequestHeaders: boundary.staffHeaders,
}));

import { mutateCommission } from "@/features/deal-commissions/actions";

const id = "12b7aaf0-bd6b-4d07-a2e3-a657148c13e7";
const payload = {
  submissionId: id,
  expectedVersion: 1,
  amountFils: 100,
  occurredOn: "2025-01-01",
};
const intent = { kind: "receipt" as const, dealId: id, payload };

beforeEach(() => {
  vi.clearAllMocks();
  boundary.session.mockResolvedValue({ id: "manager-one", role: "manager" });
  boundary.headers.mockResolvedValue(
    new Headers({ origin: "http://localhost:3100", "x-secret": "ignore" }),
  );
  boundary.staffHeaders.mockResolvedValue({ Cookie: "agency.session=signed" });
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(Response.json({ dealId: id, version: 2 })),
  );
});
afterEach(() => vi.unstubAllGlobals());

it("rejects a switch of rendered account and a live role downgrade", async () => {
  expect(await mutateCommission("different-account", intent)).toMatchObject({
    ok: false,
    error: { code: "SESSION_CHANGED" },
  });
  boundary.session.mockResolvedValue({ id: "manager-one", role: "agent" });
  expect(await mutateCommission("manager-one", intent)).toMatchObject({
    ok: false,
    error: { code: "FORBIDDEN" },
  });
  expect(fetch).not.toHaveBeenCalled();
});

it("validates strict payloads and forwards only staff credentials", async () => {
  const invalid = { ...intent, payload: { ...payload, paidFils: 500 } };
  expect(await mutateCommission("manager-one", invalid)).toMatchObject({
    ok: false,
    error: { code: "VALIDATION_ERROR" },
  });
  expect(fetch).not.toHaveBeenCalled();
  expect(await mutateCommission("manager-one", intent)).toEqual({
    ok: true,
    data: { dealId: id, version: 2 },
  });
  expect(fetch).toHaveBeenCalledWith(
    `http://localhost:4311/api/v1/staff/deals/${id}/receipts`,
    expect.objectContaining({
      method: "POST",
      body: JSON.stringify(payload),
      cache: "no-store",
      headers: {
        Accept: "application/json",
        Cookie: "agency.session=signed",
        Origin: "http://localhost:3100",
        "Content-Type": "application/json",
      },
    }),
  );
});

it("does not retry a lost response or misclassify a stale version", async () => {
  vi.mocked(fetch).mockRejectedValueOnce(new Error("lost"));
  expect(await mutateCommission("manager-one", intent)).toMatchObject({
    ok: false,
    error: { uncertain: true },
  });
  expect(fetch).toHaveBeenCalledTimes(1);
  vi.mocked(fetch).mockResolvedValueOnce(
    Response.json(
      {
        error: {
          code: "CONFLICT",
          message: "Review the deal.",
          requestId: "commission-request",
        },
      },
      { status: 409 },
    ),
  );
  const result = await mutateCommission("manager-one", intent);
  expect(result).toMatchObject({
    ok: false,
    error: { code: "CONFLICT", status: 409, requestId: "commission-request" },
  });
  if (!result.ok) expect(result.error.uncertain).toBeUndefined();
});
