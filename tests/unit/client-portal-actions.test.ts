import { beforeEach, afterEach, it, expect, vi } from "vitest";
import { NextRequest } from "next/server";
import { getSavedIds } from "@/features/client-portal/server";
import { readSaveState } from "@/features/client-portal/reconcile";

const store = vi.hoisted(() => ({
  staff: vi.fn(),
  headers: vi.fn(),
  cookies: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({
  headers: store.headers,
  cookies: store.cookies,
}));
vi.mock("@/lib/auth/server", () => ({ getStaffSession: store.staff }));
import {
  changeSave,
  acceptInvitation,
  changeLeadConnection,
} from "@/features/client-portal/actions";
import {
  POST as nativePost,
  GET as nativeGet,
} from "@/app/api/v1/client-auth/[...path]/route";

const origin = "http://localhost:3100";
const id = "12b7aaf0-bd6b-4d07-a2e3-a657148c13e7";
const cookie =
  "agency.session=staff-token; agency.client.session=client-token; unrelated=never";
const session = {
  user: {
    id: "client",
    name: "Ada",
    email: "ada@example.com",
    emailVerified: true,
  },
  session: { expiresAt: "2099-01-01T00:00:00Z" },
};
beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("API_URL", "http://localhost:4311");
  vi.stubEnv("INQUIRY_TRUSTED_CLIENT_HEADER", "x-portal-test-ip");
  vi.stubEnv(
    "INQUIRY_RELAY_SECRET",
    "test-only-long-relay-secret-with-32-characters",
  );
  store.staff.mockResolvedValue({ role: "agent", id: "staff" });
  store.headers.mockResolvedValue(
    new Headers({
      Origin: origin,
      Host: "localhost:3100",
      Cookie: cookie,
      "X-Untrusted": "never",
    }),
  );
  store.cookies.mockResolvedValue({
    get: (name: string) => ({
      value: name === "agency.session" ? "staff-token" : "client-token",
    }),
  });
  vi.stubGlobal("fetch", vi.fn());
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it("verifies client credentials live then forwards only the client cookie on a save", async () => {
  vi.mocked(fetch)
    .mockResolvedValueOnce(Response.json(session))
    .mockResolvedValueOnce(Response.json({ propertyId: id, saved: true }));
  expect(await changeSave(id, true, "client")).toEqual({ ok: true });
  expect(fetch).toHaveBeenNthCalledWith(
    1,
    "http://localhost:4311/api/v1/client-auth/get-session",
    expect.objectContaining({
      headers: { Cookie: "agency.client.session=client-token" },
      cache: "no-store",
    }),
  );
  expect(fetch).toHaveBeenNthCalledWith(
    2,
    "http://localhost:4311/api/v1/client/saved-properties/" + id,
    expect.objectContaining({
      method: "PUT",
      headers: { Cookie: "agency.client.session=client-token", Origin: origin },
    }),
  );
  expect(store.staff).not.toHaveBeenCalled();
});
it.each([true, false])(
  "rejects stale-account save intent (%s) before writing",
  async (saved) => {
    vi.mocked(fetch).mockResolvedValueOnce(Response.json(session));
    expect(await changeSave(id, saved, "previous-client")).toMatchObject({
      ok: false,
      code: "ACCOUNT_CHANGED",
      uncertain: false,
    });
    expect(fetch).toHaveBeenCalledTimes(1);
  },
);
it("does not reconcile another client's saved state into a stale control", async () => {
  vi.mocked(fetch).mockResolvedValueOnce(Response.json(session));
  expect(await readSaveState(id, "previous-client")).toBeNull();
  expect(fetch).toHaveBeenCalledTimes(1);
});
it("reconciles saved state only after verifying the rendered client identity", async () => {
  vi.mocked(fetch)
    .mockResolvedValueOnce(Response.json(session))
    .mockResolvedValueOnce(Response.json({ propertyIds: [id] }));
  expect(await readSaveState(id, "client")).toBe(true);
  expect(fetch).toHaveBeenCalledTimes(2);
});
it("preserves unknown outcomes on malformed receipts without repeating the write", async () => {
  vi.mocked(fetch)
    .mockResolvedValueOnce(Response.json(session))
    .mockResolvedValueOnce(Response.json({}));
  expect(await acceptInvitation("a".repeat(43))).toEqual({
    ok: false,
    code: "UNCONFIRMED",
    uncertain: true,
  });
  expect(fetch).toHaveBeenCalledTimes(2);
});
it("rejects unverified client sessions, mismatched origin, bad input, and agent unlink", async () => {
  vi.mocked(fetch).mockResolvedValueOnce(
    Response.json({
      ...session,
      user: { ...session.user, emailVerified: false },
    }),
  );
  expect(await changeSave(id, true, "client")).toMatchObject({
    ok: false,
    code: "UNAUTHENTICATED",
  });
  expect(await changeLeadConnection(id, { kind: "unlink" })).toMatchObject({
    ok: false,
    code: "FORBIDDEN",
  });
  expect(await changeSave("../other", false, "client")).toMatchObject({
    ok: false,
    code: "INVALID_INPUT",
  });
  store.headers.mockResolvedValue(
    new Headers({ Origin: "https://other.test", Host: "localhost:3100" }),
  );
  expect(
    await changeLeadConnection(id, { kind: "invite", expectedVersion: 1 }),
  ).toMatchObject({ ok: false, code: "INVALID_ORIGIN" });
  expect(fetch).toHaveBeenCalledTimes(1);
});
it("forwards only staff credentials for an invitation", async () => {
  const timeout = vi.spyOn(AbortSignal, "timeout");
  vi.mocked(fetch).mockResolvedValueOnce(
    Response.json({
      invitationId: id,
      expiresAt: "2026-12-31T18:30:00Z",
      delivery: "submitted",
    }),
  );
  expect(
    await changeLeadConnection(id, { kind: "invite", expectedVersion: 7 }),
  ).toEqual({ ok: true });
  expect(timeout).toHaveBeenCalledWith(60_000);
  timeout.mockRestore();
  expect(fetch).toHaveBeenCalledWith(
    expect.stringContaining("/staff/leads/" + id + "/client-invitations"),
    expect.objectContaining({
      headers: {
        Origin: origin,
        Cookie: "agency.session=staff-token",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ expectedVersion: 7 }),
    }),
  );
});
it("relays the native response while isolating cookies and signing the trusted ingress hint", async () => {
  const headersOut = new Headers();
  headersOut.append(
    "Set-Cookie",
    "agency.client.session=new; HttpOnly; Path=/",
  );
  headersOut.append("Set-Cookie", "agency.session=wrong; HttpOnly; Path=/");
  vi.mocked(fetch).mockResolvedValue(
    Response.json({ token: "native-protocol" }, { headers: headersOut }),
  );
  const path = ["sign-in", "email"];
  const request = new NextRequest(
    origin + "/api/v1/client-auth/" + path.join("/"),
    {
      method: "POST",
      headers: {
        Host: "localhost:3100",
        Origin: origin,
        Cookie: cookie,
        "Content-Type": "application/json",
        "x-portal-test-ip": "192.0.2.1",
        "x-inquiry-client-key": "forged",
      },
      body: JSON.stringify({
        email: "ada@example.com",
        password: "test-password",
      }),
    },
  );
  const result = await nativePost(request, {
    params: Promise.resolve({ path }),
  });
  expect(result.status).toBe(200);
  const sent = vi.mocked(fetch).mock.calls[0]?.[1]?.headers as Headers;
  expect(sent.get("cookie")).toBe("agency.client.session=client-token");
  expect(sent.get("x-inquiry-client-key")).toMatch(/^[a-f0-9]{64}$/);
  expect(sent.has("x-portal-test-ip")).toBe(false);
  expect(result.headers.getSetCookie()).toEqual([
    "agency.client.session=new; HttpOnly; Path=/",
  ]);
});
it("forwards an empty native sign-out without synthesizing a request body", async () => {
  vi.mocked(fetch).mockResolvedValue(Response.json({ success: true }));
  const request = new NextRequest(origin + "/api/v1/client-auth/sign-out", {
    method: "POST",
    headers: {
      Host: "localhost:3100",
      Origin: origin,
      Cookie: cookie,
      "Content-Type": "application/json",
    },
    body: "",
  });

  const result = await nativePost(request, {
    params: Promise.resolve({ path: ["sign-out"] }),
  });

  expect(result.status).toBe(200);
  expect(fetch).toHaveBeenCalledWith(
    "http://localhost:4311/api/v1/client-auth/sign-out",
    expect.objectContaining({
      method: "POST",
      body: undefined,
    }),
  );
});
it("forwards a declared native sign-out body through the existing bounded path", async () => {
  vi.mocked(fetch).mockResolvedValue(Response.json({ success: true }));
  const request = new NextRequest(origin + "/api/v1/client-auth/sign-out", {
    method: "POST",
    headers: {
      Host: "localhost:3100",
      Origin: origin,
      Cookie: cookie,
      "Content-Type": "application/json",
      "Content-Length": "2",
    },
    body: "{}",
  });

  const result = await nativePost(request, {
    params: Promise.resolve({ path: ["sign-out"] }),
  });
  const sent = vi.mocked(fetch).mock.calls[0]?.[1];

  expect(result.status).toBe(200);
  expect(await new Response(sent?.body).text()).toBe("{}");
});
it("forwards an unframed native sign-out body through the existing bounded path", async () => {
  vi.mocked(fetch).mockResolvedValue(Response.json({ success: true }));
  const request = new NextRequest(origin + "/api/v1/client-auth/sign-out", {
    method: "POST",
    headers: {
      Host: "localhost:3100",
      Origin: origin,
      Cookie: cookie,
      "Content-Type": "application/json",
    },
    body: "{}",
  });

  const result = await nativePost(request, {
    params: Promise.resolve({ path: ["sign-out"] }),
  });
  const sent = vi.mocked(fetch).mock.calls[0]?.[1];

  expect(result.status).toBe(200);
  expect(await new Response(sent?.body).text()).toBe("{}");
});
it("keeps the native sign-out body limit", async () => {
  const request = new NextRequest(origin + "/api/v1/client-auth/sign-out", {
    method: "POST",
    headers: {
      Host: "localhost:3100",
      Origin: origin,
      "Content-Type": "application/json",
      "Content-Length": String(16 * 1024 + 1),
    },
    body: "x",
  });

  const result = await nativePost(request, {
    params: Promise.resolve({ path: ["sign-out"] }),
  });

  expect(result.status).toBe(413);
  expect(await result.json()).toMatchObject({ code: "PAYLOAD_TOO_LARGE" });
  expect(fetch).not.toHaveBeenCalled();
});
it("keeps the native sign-out body limit without framing headers", async () => {
  const request = new NextRequest(origin + "/api/v1/client-auth/sign-out", {
    method: "POST",
    headers: {
      Host: "localhost:3100",
      Origin: origin,
      "Content-Type": "application/json",
    },
    body: "x".repeat(16 * 1024 + 1),
  });

  const result = await nativePost(request, {
    params: Promise.resolve({ path: ["sign-out"] }),
  });

  expect(result.status).toBe(413);
  expect(await result.json()).toMatchObject({ code: "PAYLOAD_TOO_LARGE" });
  expect(fetch).not.toHaveBeenCalled();
});
it("keeps extended native auth routes unreachable", async () => {
  const result = await nativeGet(
    new NextRequest(origin + "/api/v1/client-auth/list-sessions"),
    { params: Promise.resolve({ path: ["list-sessions"] }) },
  );
  expect(result.status).toBe(404);
  expect(fetch).not.toHaveBeenCalled();
});

it("checks all saved IDs through one bounded, private state read", async () => {
  vi.mocked(fetch).mockResolvedValueOnce(Response.json({ propertyIds: [id] }));
  expect(await getSavedIds()).toEqual(new Set([id]));
  expect(fetch).toHaveBeenCalledExactlyOnceWith(
    "http://localhost:4311/api/v1/client/saved-properties/state",
    expect.objectContaining({
      cache: "no-store",
      headers: { Cookie: "agency.client.session=client-token" },
    }),
  );
});
it("keeps invalid saved-state responses distinct from an empty set", async () => {
  vi.mocked(fetch).mockResolvedValueOnce(Response.json({ items: [] }));
  await expect(getSavedIds()).rejects.toThrow();
});

it("preserves only the fixed native verification callback and its safe error code", async () => {
  const callback = "https://agency.test/portal/verify-email";
  const request = new NextRequest(
    "http://frontend-internal:3100/api/v1/client-auth/verify-email?token=sample&callbackURL=" +
      encodeURIComponent(callback),
    { headers: { Host: "agency.test" } },
  );
  const params = Promise.resolve({ path: ["verify-email"] });
  const valid = callback + "?error=token_expired";
  vi.mocked(fetch)
    .mockResolvedValueOnce(Response.redirect(valid, 302))
    .mockResolvedValueOnce(Response.redirect("https://elsewhere.test/", 302));
  const success = await nativeGet(request, { params });
  expect(success.status).toBe(302);
  expect(success.headers.get("Location")).toBe(valid);
  const rejected = await nativeGet(request, { params });
  expect(rejected.status).toBe(502);
  expect(rejected.headers.has("Location")).toBe(false);
});
