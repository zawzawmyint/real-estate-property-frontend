import { beforeEach, afterEach, it, expect, vi } from "vitest";
import { randomUUID } from "node:crypto";
import { fileProblem, maxBytes } from "@/features/documents/model";
import { safePortalReturn } from "@/features/client-portal/input";
const fixture = vi.hoisted(() => ({
  headers: vi.fn(),
  staff: vi.fn(),
  client: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ headers: fixture.headers }));
vi.mock("@/lib/api/server", () => ({
  getStaffRequestHeaders: async () => ({ Cookie: "staff=session" }),
  getBackendOrigin: () => "http://localhost:4311",
}));
vi.mock("@/lib/auth/server", () => ({ getStaffSession: fixture.staff }));
vi.mock("@/features/client-portal/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/client-portal/server")>()),
  clientCookie: async () => ({ Cookie: "client=session" }),
  getClientSession: fixture.client,
}));
import { changeDocument, refreshDocuments } from "@/features/documents/actions";
import { relay } from "@/features/documents/relay";
const origin = "http://localhost:3100";
const baseHeaders = {
  Origin: origin,
  Host: "localhost:3100",
  "X-Untrusted": "not forwarded",
};
const key = randomUUID(),
  id = randomUUID(),
  leadId = randomUUID();
const api = vi.fn();
beforeEach(() => {
  vi.resetAllMocks();
  vi.stubGlobal("fetch", api);
  fixture.headers.mockResolvedValue(new Headers(baseHeaders));
  fixture.staff.mockResolvedValue({ id: "staff" });
  fixture.client.mockResolvedValue({ id: "client" });
});
afterEach(() => vi.unstubAllGlobals());

it("only accepts the localized account document path as a login return", () => {
  expect(safePortalReturn("/ar/portal/documents")).toBe("/portal/documents");
  expect(safePortalReturn("/portal/documents?target=/crm")).toBe(
    "/portal/saved-properties",
  );
});
it("rejects the whole selection for count, size, or a mismatched extension", () => {
  const png = new File(["example"], "front.png", { type: "image/png" });
  expect(fileProblem([png, png])).toBeUndefined();
  expect(
    fileProblem([
      png,
      new File(["example"], "wrong.pdf", { type: "image/png" }),
    ]),
  ).toBe("format");
  expect(fileProblem(Array(6).fill(png))).toBe("count");
  expect(fileProblem([new File([], "empty.png", { type: "image/png" })])).toBe(
    "size",
  );
  expect(fileProblem(Array(3).fill({ size: 9 * 1024 * 1024 }))).toBe("size");
});
it("checks actor, realm, action fields and origin before a business mutation", async () => {
  const input = { action: "verify", id, expectedRevision: 1 };
  expect(await changeDocument({ actorId: "client" }, key, input)).toBe(422);
  expect(await changeDocument({ actorId: "stale", leadId }, key, input)).toBe(
    401,
  );
  expect(
    await changeDocument({ actorId: "staff", leadId }, key, {
      ...input,
      action: "reject",
      reason: " ",
    }),
  ).toBe(422);
  expect(
    await changeDocument({ actorId: "staff", leadId }, key, {
      ...input,
      extra: true,
    }),
  ).toBe(422);
  fixture.headers.mockResolvedValue(
    new Headers({ ...baseHeaders, Origin: "https://example.net" }),
  );
  expect(await changeDocument({ actorId: "staff", leadId }, key, input)).toBe(
    403,
  );
  expect(api).not.toHaveBeenCalled();
});
it("uses the correct sender, decision and operation key and never retries an uncertain request", async () => {
  api.mockRejectedValueOnce(new Error("offline"));
  expect(
    await changeDocument({ actorId: "staff", leadId }, key, {
      action: "reject",
      id,
      expectedRevision: 2,
      reason: " replace ",
    }),
  ).toBe(0);
  expect(api).toHaveBeenCalledTimes(1);
  expect(api).toHaveBeenCalledWith(
    "http://localhost:4311/api/v1/staff/leads/" +
      leadId +
      "/documents/requests/" +
      id +
      "/review",
    expect.objectContaining({
      headers: {
        Cookie: "staff=session",
        Origin: origin,
        "Idempotency-Key": key,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        expectedRevision: 2,
        reason: "replace",
        decision: "reject",
      }),
    }),
  );
});
it("revokes just one grant with the client cookie and expected revision", async () => {
  api.mockResolvedValueOnce(new Response(null, { status: 204 }));
  expect(
    await changeDocument({ actorId: "client" }, key, {
      action: "revoke",
      id,
      expectedRevision: 3,
    }),
  ).toBe(200);
  expect(api).toHaveBeenCalledWith(
    "http://localhost:4311/api/v1/client/documents/grants/" + id,
    expect.objectContaining({
      method: "DELETE",
      headers: {
        Cookie: "client=session",
        Origin: origin,
        "Idempotency-Key": key,
        "If-Match": "3",
      },
    }),
  );
});
it("drops private rows when the account changes", async () => {
  expect(await refreshDocuments({ actorId: "stale" })).toEqual({
    data: null,
    status: 401,
  });
  expect(api).not.toHaveBeenCalled();
});
function upload(extra: Record<string, string> = {}) {
  return new Request(origin + "/api/v1/client/documents/library", {
    method: "POST",
    headers: {
      ...baseHeaders,
      "Idempotency-Key": key,
      "Content-Type": "multipart/form-data; boundary=browser",
      "Content-Length": "4",
      "X-Document-Actor": "client",
      ...extra,
    },
    body: "body",
  });
}
it("denies invalid destinations, origin and byte limits before opening a stream", async () => {
  expect((await relay(upload(), ["records"])).status).toBe(404);
  expect(
    (await relay(upload({ Origin: "https://other.test" }), ["library"])).status,
  ).toBe(403);
  expect(
    (
      await relay(upload({ "Content-Length": String(maxBytes + 65537) }), [
        "library",
      ])
    ).status,
  ).toBe(413);
  expect(
    (await relay(upload(), ["requests", id, "review"], leadId)).status,
  ).toBe(404);
  expect(api).not.toHaveBeenCalled();
});
it("turns off file transfer when disabled", async () => {
  api.mockResolvedValueOnce(Response.json({ enabled: false }));
  expect((await relay(upload(), ["library"])).status).toBe(404);
  expect(api).toHaveBeenCalledTimes(1);
});
it("streams only to the authenticated collection without client-supplied cookies", async () => {
  api
    .mockResolvedValueOnce(Response.json({ enabled: true }))
    .mockResolvedValueOnce(
      Response.json({ result: "not relayed" }, { status: 201 }),
    );
  const request = upload({ Cookie: "untrusted" });
  const response = await relay(request, ["library"]);
  expect(response.status).toBe(201);
  expect(await response.text()).toBe("");
  expect(response.headers.get("cache-control")).toBe("private, no-store");
  const [url, init] = api.mock.calls[1]!;
  expect(url).toBe("http://localhost:4311/api/v1/client/documents/library");
  expect(init.body).toBe(request.body);
  expect(init.headers.get("Cookie")).toBe("client=session");
  expect(init.headers.has("X-Untrusted")).toBe(false);
});
it("restricts preview media and disallows query pollution", async () => {
  const path = ["requests", id, "files", randomUUID()];
  const url =
    origin + "/api/v1/client/documents/" + path.join("/") + "?mode=preview";
  expect((await relay(new Request(url + "&mode=download"), path)).status).toBe(
    404,
  );
  api
    .mockResolvedValueOnce(Response.json({ enabled: true }))
    .mockResolvedValueOnce(
      new Response("pdf", { headers: { "Content-Type": "application/pdf" } }),
    );
  expect((await relay(new Request(url), path)).status).toBe(415);
});

it("uses the deal authorized by the staff records page and rejects inconsistent link snapshots", async () => {
  const records = {
    items: [],
    total: 0,
    eligibleDealId: id,
    linkRevision: key,
  };
  const requests = {
    items: [],
    total: 0,
    verified: 0,
    required: 0,
    writable: true,
    linkRevision: key,
    clientName: "Fixture",
  };
  const scope = { actorId: "staff", leadId };
  api
    .mockResolvedValueOnce(Response.json(requests))
    .mockResolvedValueOnce(Response.json(records));
  const current = await refreshDocuments(scope);
  expect(current.data?.eligibleDealId).toBe(id);
  api
    .mockResolvedValueOnce(Response.json(requests))
    .mockResolvedValueOnce(Response.json({ ...records, linkRevision: null }));
  expect(await refreshDocuments(scope)).toEqual({ data: null, status: 409 });
});

it("denies mixed realms and extra parameters for staff-only file paths", async () => {
  const path = ["records", id, "files", key];
  const url =
    origin +
    "/api/v1/staff/leads/" +
    leadId +
    "/documents/" +
    path.join("/") +
    "?mode=download";
  expect((await relay(new Request(url), path)).status).toBe(404);
  expect(
    (await relay(new Request(url + "&id=" + key), path, leadId)).status,
  ).toBe(404);
  expect(
    (
      await relay(
        new Request(url, { headers: { "sec-fetch-site": "cross-site" } }),
        path,
        leadId,
      )
    ).status,
  ).toBe(403);
  expect(api).not.toHaveBeenCalled();
});
