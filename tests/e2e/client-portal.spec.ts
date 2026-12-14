import { capturedPortalLink as emailLink } from "../fixtures/client-portal-mail";
import { createHash, randomUUID } from "node:crypto";
import { test, expect, type Page, type TestInfo } from "@playwright/test";
import { createReviewedLead } from "../fixtures/create-lead";
import { capturePortalZoom } from "../fixtures/client-portal-zoom";

test.skip(
  process.env.STAFF_E2E_CLIENT_PORTAL !== "1",
  "Requires the disposable portal and captured SMTP fixture.",
);
test.setTimeout(180_000);
const origin = "http://localhost:3100";
const headers = { Origin: origin };
const password = "Test-only portal password 17!";

test("capability resolution preserves navigation focus and native verification errors offer a resend", async ({
  page,
}, info) => {
  const mobile = info.project.name === "mobile";
  await page.goto("/contact");
  const nav = page.getByRole("navigation", { name: "Main navigation" });
  const portalLink = nav.getByRole("link", {
    name: "Client portal",
    exact: true,
  });
  if (mobile) {
    await page.getByRole("button", { name: "Menu", exact: true }).click();
    await expect(portalLink).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(
      page.getByRole("dialog", { name: "Explore Avenor" }),
    ).toBeHidden();
  } else await expect(portalLink).toBeVisible();
  const control = "http://127.0.0.1:4312/_e2e/rules";
  const created = await page.request.post(control, {
    data: { method: "GET", path: "/api/v1/public/client-portal" },
  });
  expect(created.status()).toBe(201);
  const rule = control + "/" + (await created.json()).id;
  try {
    await page.goto("/contact", { waitUntil: "commit" });
    await expect
      .poll(async () => (await (await page.request.get(rule)).json()).hits)
      .toBe(1);
    if (mobile)
      await page.getByRole("button", { name: "Menu", exact: true }).click();
    const buy = nav.getByRole("link", { name: "Buy", exact: true });
    await buy.focus();
    await expect(buy).toBeFocused();
    await expect(portalLink).toHaveCount(0);
    await page.request.post(rule + "/release");
    await expect(portalLink).toBeVisible();
    await expect(buy).toBeFocused();
    if (mobile)
      await expect(
        page.getByRole("dialog", { name: "Explore Avenor" }),
      ).toBeVisible();
  } finally {
    await page.request.delete(rule);
  }
  await page.goto(
    "/api/v1/client-auth/verify-email?token=invalid&callbackURL=" +
      encodeURIComponent(origin + "/portal/verify-email"),
  );
  await expect(
    page.getByText(/This verification link has expired or is invalid/),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Resend verification email" }),
  ).toBeEnabled();
  await expect.poll(() => new URL(page.url()).search).toBe("");
});

async function captureAccount(page: Page, info: TestInfo, name: string) {
  const original = page.viewportSize();
  await page.screenshot({
    path: info.outputPath(name + ".png"),
    fullPage: true,
  });
  if (info.project.name !== "desktop" || !original) return;
  try {
    for (const width of [1440, 768, 390, 320]) {
      await page.setViewportSize({ width, height: original.height });
      await expect
        .poll(() =>
          page.evaluate(
            () => document.documentElement.scrollWidth <= window.innerWidth,
          ),
        )
        .toBe(true);
      await page.screenshot({
        path: info.outputPath(name + "-" + width + ".png"),
        fullPage: true,
      });
    }
  } finally {
    await page.setViewportSize(original);
  }
  await capturePortalZoom(page, info.outputPath(name + "-native-200.png"));
}

async function checkStreaming(
  page: Page,
  {
    path,
    endpoint,
    heading,
    cookieName,
  }: { path: string; endpoint: string; heading: string; cookieName: string },
) {
  const cookie = (await page.context().cookies()).find(
    (entry) => entry.name === cookieName,
  );
  if (!cookie) throw new Error("Missing streaming test session.");
  const control = "http://127.0.0.1:4312/_e2e/rules";
  const rule = await page.request.post(control, {
    data: {
      path: endpoint,
      method: "GET",
      sessionDigest: createHash("sha256")
        .update(decodeURIComponent(cookie.value))
        .digest("hex"),
    },
  });
  expect(rule.status()).toBe(201);
  const ruleUrl = control + "/" + (await rule.json()).id;
  try {
    await page.goto(path, { waitUntil: "commit" });
    await expect
      .poll(async () => (await (await page.request.get(ruleUrl)).json()).hits)
      .toBe(1);
    await expect(
      page.getByRole("heading", { name: heading, exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", {
        name:
          cookieName === "agency.session"
            ? "Invite to client portal"
            : "Save property",
        exact: true,
      }),
    ).toHaveCount(0);
  } finally {
    await page.request.delete(ruleUrl);
  }
}

async function register(page: Page, email: string) {
  await expect(
    page.getByRole("heading", { name: "Create an account", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Create account", exact: true }),
  ).toBeEnabled();
  await page.getByLabel("Full name").fill("Portal browser client");
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(
    page.getByText(/Check your inbox for a verification link/),
  ).toBeVisible();
}
async function verify(page: Page, email: string) {
  await page.goto(await emailLink(page.request, email, "/portal/verify-email"));
  await page.getByRole("button", { name: "Verify email", exact: true }).click();
  await expect(page.getByText("Your email address is verified.")).toBeVisible();
  await expect
    .poll(async () =>
      (await page.request.get("/api/v1/client-auth/get-session")).json(),
    )
    .toBeNull();
}
async function login(page: Page, email: string, secret = password) {
  await expect(
    page.getByRole("heading", { name: "Client sign in", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Sign in", exact: true }),
  ).toBeEnabled();
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(secret);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
}
async function staff(page: Page, project: string, role: "agent" | "manager") {
  const response = await page.request.post("/api/v1/auth/sign-in/email", {
    headers,
    data: {
      email: `e2e-client-portal-${project}-${role}@example.com`,
      password: process.env.STAFF_E2E_PASSWORD,
      rememberMe: true,
    },
  });
  expect(response.status()).toBe(200);
  return (await (await page.request.get("/api/v1/auth/get-session")).json())
    .user as { id: string; email: string };
}
async function property(page: Page) {
  return (
    await (await page.request.get("/api/v1/properties?purpose=sale")).json()
  ).items[0] as { id: string; title: string };
}

async function verifiedAccount(page: Page, prefix: string) {
  const email = prefix + randomUUID() + "@example.com";
  await page.goto("/portal/register");
  await register(page, email);
  await verify(page, email);
  await page.goto("/portal/login");
  await login(page, email);
  await expect(page).toHaveURL(/\/portal\/saved-properties$/);
  return email;
}

async function saveListing(page: Page, id: string) {
  await page.goto("/properties/" + id);
  await page
    .getByRole("button", { name: "Save property", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Remove from saved" }),
  ).toBeEnabled();
}

test("stale saved controls reject an account switch in another tab before any write", async ({
  page,
}, info) => {
  await page.context().setExtraHTTPHeaders({
    "x-e2e-client-ip":
      info.project.name === "desktop" ? "192.0.2.201" : "192.0.2.202",
  });
  const listing = await property(page);
  const emailB = await verifiedAccount(page, "portal-switch-b-");
  await saveListing(page, listing.id);
  expect(
    (
      await page.request.post("/api/v1/client-auth/sign-out", { headers })
    ).status(),
  ).toBe(200);
  const emailA = await verifiedAccount(page, "portal-switch-a-");
  await saveListing(page, listing.id);
  await page.goto("/portal/saved-properties");
  await expect(
    page.getByRole("button", { name: "Remove from saved" }),
  ).toBeEnabled();

  const other = await page.context().newPage();
  try {
    expect(
      (
        await other.request.post("/api/v1/client-auth/sign-out", { headers })
      ).status(),
    ).toBe(200);
    await other.goto("/portal/login");
    await login(other, emailB);
    await expect(
      other.getByRole("heading", { name: listing.title, exact: true }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Remove from saved" }).click();
    await expect(
      page.getByText(
        "Your account changed. Refresh before updating saved properties.",
      ),
    ).toBeVisible();
    await other.reload();
    await expect(
      other.getByRole("heading", { name: listing.title, exact: true }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Refresh saved status", exact: true })
      .click();
    await page.getByRole("button", { name: "Remove from saved" }).click();
    await expect(
      page.getByRole("heading", { name: "No saved properties yet" }),
    ).toBeVisible();
    expect(
      (
        await other.request.post("/api/v1/client-auth/sign-out", { headers })
      ).status(),
    ).toBe(200);
    await other.goto("/portal/login");
    await login(other, emailA);
    await expect(
      other.getByRole("heading", { name: listing.title, exact: true }),
    ).toBeVisible();
  } finally {
    await other.close();
  }
});

test("unavailable saves return to their collection after session loss and explicit sign-in", async ({
  page,
}, info) => {
  await page.context().setExtraHTTPHeaders({
    "x-e2e-client-ip":
      info.project.name === "desktop" ? "192.0.2.203" : "192.0.2.204",
  });
  await staff(page, info.project.name, "manager");
  // Keep the mutating case on a distinct non-featured rental per viewport.
  // Other portal journeys deliberately browse sale inventory in parallel.
  const query = new URLSearchParams({
    purpose: "rent",
    type: info.project.name === "desktop" ? "apartment" : "villa",
    location: info.project.name === "desktop" ? "Dubai Hills Estate" : "Meydan",
  });
  const listing = (
    await (await page.request.get("/api/v1/properties?" + query)).json()
  ).items[0] as { id: string; title: string };
  expect(listing).toBeDefined();
  const email = await verifiedAccount(page, "portal-unavailable-");
  await saveListing(page, listing.id);
  const endpoint = "/api/v1/staff/properties/" + listing.id;
  const unavailable = await page.request.patch(endpoint, {
    headers,
    data: { availability: "rented" },
  });
  expect(unavailable.status()).toBe(200);
  try {
    await page.goto("/portal/saved-properties");
    await expect(
      page.getByRole("heading", { name: "Unavailable property", exact: true }),
    ).toBeVisible();
    expect(
      (await page.request.get("/api/v1/properties/" + listing.id)).status(),
    ).toBe(404);
    const other = await page.context().newPage();
    try {
      expect(
        (
          await other.request.post("/api/v1/client-auth/sign-out", { headers })
        ).status(),
      ).toBe(200);
    } finally {
      await other.close();
    }
    await page.getByRole("button", { name: "Remove from saved" }).click();
    const signIn = page.getByRole("link", {
      name: "Sign in again",
      exact: true,
    });
    await expect(signIn).toHaveAttribute(
      "href",
      "/portal/login?returnTo=%2Fportal%2Fsaved-properties",
    );
    await signIn.click();
    await login(page, email);
    await expect(page).toHaveURL(/\/portal\/saved-properties$/);
    await expect(
      page.getByRole("heading", { name: "Unavailable property", exact: true }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Remove from saved" }).click();
    await expect(
      page.getByRole("heading", { name: "No saved properties yet" }),
    ).toBeVisible();
  } finally {
    const restored = await page.request.patch(endpoint, {
      headers,
      data: { availability: "available" },
    });
    expect(restored.status()).toBe(200);
  }
});

test("staff can revoke an invitation after a note changes the lead version", async ({
  page,
}, info) => {
  await staff(page, info.project.name, "manager");
  const response = await createReviewedLead(page.request, {
    headers,
    data: {
      submissionId: randomUUID(),
      name: "Portal note " + randomUUID().slice(0, 8),
      email: "portal-note-" + randomUUID() + "@example.com",
      purpose: "sale",
      source: "call",
    },
  });
  expect(response.status()).toBe(201);
  const lead = await response.json();
  await page.goto("/crm/leads/" + lead.id);
  await page
    .getByRole("button", { name: "Invite to client portal", exact: true })
    .click();
  await expect(
    page.getByText("Invitation submitted for delivery."),
  ).toBeVisible();
  await page
    .getByLabel("Note", { exact: true })
    .fill("Contact updated after sending the invitation.");
  await page.getByRole("button", { name: "Add note", exact: true }).click();
  await expect(page.getByText(/Invitation expired or outdated/)).toBeVisible();
  await page
    .getByRole("button", { name: "Revoke invitation", exact: true })
    .click();
  await expect(page.getByText("Invitation revoked.")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Invite to client portal", exact: true }),
  ).toBeEnabled();
});

test("verified account saves explicitly, persists, resets its password and signs out independently of staff", async ({
  page: signup,
}, info) => {
  const page = await signup.context().newPage();
  await signup.context().setExtraHTTPHeaders({
    "x-e2e-client-ip":
      info.project.name === "desktop" ? "192.0.2.191" : "192.0.2.192",
  });
  const manager = await staff(signup, info.project.name, "manager");
  const email = "portal-save-" + randomUUID() + "@example.com";
  const listing = await property(page);
  await signup.goto("/properties/" + listing.id);
  await signup
    .getByRole("link", { name: "Save property", exact: true })
    .click();
  await expect(
    signup.getByRole("heading", { name: "Client sign in" }),
  ).toBeVisible();
  await signup
    .getByRole("link", { name: "Create an account", exact: true })
    .click();
  await register(signup, email);
  await signup.getByRole("link", { name: "Sign in", exact: true }).click();
  await login(signup, email);
  await expect(
    signup.getByText(/Verify your email before signing in/),
  ).toBeVisible();
  await verify(page, email);
  await page.getByRole("link", { name: "Sign in", exact: true }).click();
  await login(page, email);
  await expect(page).toHaveURL(new RegExp(listing.id + "$"));
  if (info.project.name === "desktop") {
    await expect(
      page.getByRole("button", { name: "Save property", exact: true }),
    ).toBeVisible();
    await checkStreaming(page, {
      path: "/properties/" + listing.id,
      endpoint: "/api/v1/client/saved-properties/state",
      heading: listing.title,
      cookieName: "agency.client.session",
    });
  }
  const save = page.getByRole("button", { name: "Save property", exact: true });
  await expect(save).toHaveAttribute("aria-pressed", "false");
  await save.click();
  await expect(
    page.getByRole("button", { name: "Remove from saved" }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.goto("/portal/saved-properties");
  await expect(
    page.getByRole("heading", { name: listing.title, exact: true }),
  ).toBeVisible();
  await captureAccount(page, info, "client-saved");
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(page).toHaveURL(/\/portal\/login/);
  const session = await (
    await page.request.get("/api/v1/auth/get-session")
  ).json();
  expect(session.user.id).toBe(manager.id);
  await page.getByRole("link", { name: "Forgot password?" }).click();
  await expect(
    page.getByRole("heading", { name: "Forgot password?", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Send reset email", exact: true }),
  ).toBeEnabled();
  await page.getByLabel("Email address").fill(email);
  await page.getByRole("button", { name: "Send reset email" }).click();
  await expect(page.getByText(/If an account uses this address/)).toBeVisible();
  await page.goto(
    await emailLink(page.request, email, "/portal/reset-password"),
  );
  await expect(
    page.getByRole("button", { name: "Reset password", exact: true }),
  ).toBeEnabled();
  await page.getByLabel("New password", { exact: true }).fill(password + "x");
  await page
    .getByRole("button", { name: "Reset password", exact: true })
    .click();
  await expect(page.getByText(/Your password has been reset/)).toBeVisible();
  await page.getByRole("link", { name: "Sign in", exact: true }).click();
  await login(page, email, password + "x");
  await expect(
    page.getByRole("heading", { name: listing.title, exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Remove from saved" }).click();
  await expect(
    page.getByRole("heading", { name: "No saved properties yet" }),
  ).toBeVisible();
});

test("invited client confirms connection, reads the scheduled viewing, and loses access after staff unlinks", async ({
  page,
  browser,
}, info) => {
  await page.setExtraHTTPHeaders({
    "x-e2e-client-ip":
      info.project.name === "desktop" ? "192.0.2.193" : "192.0.2.194",
  });
  const email = "portal-view-" + randomUUID() + "@example.com";
  const agent = await staff(page, info.project.name, "agent");
  await staff(page, info.project.name, "manager");
  const leadResponse = await createReviewedLead(page.request, {
    headers,
    data: {
      submissionId: randomUUID(),
      name: "Portal invitation " + randomUUID().slice(0, 8),
      email,
      purpose: "sale",
      source: "call",
      assignedAgentId: agent.id,
    },
  });
  expect(leadResponse.status()).toBe(201);
  const lead = await leadResponse.json();
  const listing = await property(page);
  const start = Date.now() + 172800000;
  const booking = await page.request.post("/api/v1/staff/viewings", {
    headers,
    data: {
      submissionId: randomUUID(),
      leadId: lead.id,
      propertyId: listing.id,
      expectedLeadVersion: lead.version,
      startsAt: new Date(start).toISOString(),
      endsAt: new Date(start + 3600000).toISOString(),
    },
  });
  expect(booking.status()).toBe(201);
  if (info.project.name === "desktop") {
    await checkStreaming(page, {
      path: "/crm/leads/" + lead.id,
      endpoint: "/api/v1/staff/leads/" + lead.id + "/client-portal",
      heading: lead.name,
      cookieName: "agency.session",
    });
  } else await page.goto("/crm/leads/" + lead.id);
  await page.getByRole("button", { name: "Invite to client portal" }).click();
  await expect(
    page.getByText("Invitation submitted for delivery."),
  ).toBeVisible();
  const invitation = await emailLink(
    page.request,
    email,
    "/portal/invitations/accept",
  );
  await expect(
    page.getByRole("button", { name: "Resend invitation" }),
  ).toBeVisible();
  const context = await browser.newContext({
    ...info.project.use,
    baseURL: origin,
    extraHTTPHeaders: {
      "x-e2e-client-ip":
        info.project.name === "desktop" ? "192.0.2.195" : "192.0.2.196",
    },
  });
  try {
    const client = await context.newPage();
    await client.goto(invitation);
    await expect(
      client.getByText(/reopen the link in your invitation email/),
    ).toBeVisible();
    expect(new URL(client.url()).hash).toBe("");
    await client
      .getByRole("link", { name: "Create an account", exact: true })
      .click();
    await register(client, email);
    await verify(client, email);
    await client.goto("/portal/login");
    await login(client, email);
    await expect(
      client.getByRole("heading", { name: "Saved properties", exact: true }),
    ).toBeVisible();
    await client.goto("/portal/viewings");
    await expect(
      client.getByRole("heading", { name: "No upcoming viewings" }),
    ).toBeVisible();
    await client.goto("/portal/invitations/accept#token=" + "a".repeat(43));
    await client.getByRole("button", { name: "Confirm connection" }).click();
    await expect(
      client.getByText(/This invitation can’t be used/),
    ).toBeVisible();
    await client.goto(invitation);
    await expect(
      client.getByRole("button", { name: "Confirm connection" }),
    ).toBeVisible();
    await expect.poll(() => new URL(client.url()).hash).toBe("");
    await client.getByRole("button", { name: "Confirm connection" }).click();
    await expect(client.getByText("Your account is connected.")).toBeVisible();
    await client
      .getByRole("link", { name: "My viewings", exact: true })
      .click();
    await expect(
      client.getByRole("heading", { name: listing.title, exact: true }),
    ).toBeVisible();
    await expect(client.getByText(/Dubai time/)).toBeVisible();
    await expect(
      client.getByRole("button", { name: /reschedule|cancel viewing|book/i }),
    ).toHaveCount(0);
    expect(
      (await client.request.get("/api/v1/staff/leads/" + lead.id)).status(),
    ).toBe(401);
    await captureAccount(client, info, "client-viewings");
    await page.reload();
    await page.getByRole("button", { name: "Unlink account" }).click();
    await page.getByRole("button", { name: "Confirm unlink" }).click();
    await expect(page.getByText("Client account unlinked.")).toBeVisible();
    await client.getByRole("button", { name: "Refresh", exact: true }).click();
    await expect(
      client.getByRole("heading", { name: "No upcoming viewings" }),
    ).toBeVisible();
  } finally {
    await context.close();
  }
});

test("private documents support two-sided submission, review, reuse and independent withdrawal", async ({
  page,
}, info) => {
  test.skip(
    process.env.STAFF_E2E_DOCUMENTS !== "1",
    "Requires disposable document storage and scanner",
  );
  test.setTimeout(300000);
  const email = await verifiedAccount(page, "documents-");
  const agent = await staff(page, info.project.name, "agent");
  await staff(page, info.project.name, "manager");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const dialog = page.getByRole("dialog");
  async function confirm(name: string) {
    await dialog.getByRole("button", { name, exact: true }).click();
    await expect(dialog).toBeHidden({ timeout: 30000 });
    await expect(page.getByText("Documents updated.")).toBeVisible();
  }
  let nextInvitation = 0;
  async function linkedLead() {
    const created = await createReviewedLead(page.request, {
      headers,
      data: {
        submissionId: randomUUID(),
        name: "Document " + randomUUID().slice(0, 8),
        email,
        purpose: "sale",
        source: "call",
        assignedAgentId: agent.id,
      },
    });
    expect(created.status()).toBe(201);
    const url = "/crm/leads/" + (await created.json()).id;
    await page.goto(url);
    // Portal invitations to the same recipient have a one-minute cooldown.
    const remaining = nextInvitation - Date.now();
    if (remaining > 0)
      await new Promise((resolve) => setTimeout(resolve, remaining));
    await button("Invite to client portal").click();
    await expect(
      page.getByText("Invitation submitted for delivery."),
    ).toBeVisible();
    nextInvitation = Date.now() + 60_000;
    await page.goto(
      await emailLink(page.request, email, "/portal/invitations/accept"),
    );
    await button("Confirm connection").click();
    await expect(page.getByText("Your account is connected.")).toBeVisible();
    await page.goto(url);
    await button("Request documents").click();
    await dialog.getByLabel("Emirates ID").check();
    await confirm("Request documents");
    return url;
  }
  const first = await linkedLead();
  await button("Send reminder").click();
  await confirm("Send reminder");
  await page.goto("/portal/documents");
  await button("Share new files").focus();
  await page.keyboard.press("Enter");
  const png = await page.locator("h1").first().screenshot();
  const files = ["front", "back"].map((name) => ({
    name: name + ".png",
    mimeType: "image/png",
    buffer: png,
  }));
  const picker = dialog.locator("input[type=file]");
  await picker.setInputFiles([
    ...files,
    { name: "bad.txt", mimeType: "text/plain", buffer: Buffer.from("no") },
  ]);
  await expect(dialog.getByText(/Choose matching PDF/)).toBeVisible();
  await dialog.getByRole("button", { name: "Remove bad.txt" }).click();
  await confirm("Share new files");
  await expect(page.getByText("Pending review", { exact: true })).toBeVisible();
  await page.goto(first);
  await expect(
    page.getByRole("button", { name: /^Download file-/ }),
  ).toHaveCount(2);
  await button("Preview file-1.png").click();
  await expect(dialog.getByRole("img")).toBeVisible();
  await page.keyboard.press("Escape");
  await button("Reject submission").click();
  await dialog
    .getByLabel("Reason shown to the client")
    .fill("Please upload clear images");
  await confirm("Reject submission");
  await page.goto("/portal/documents");
  await expect(page.getByText("Please upload clear images")).toBeVisible();
  await button("Add new version").click();
  await picker.setInputFiles(files);
  await confirm("Add new version");
  await button("Share this version").click();
  await confirm("Share this version");
  await page.goto(first);
  await button("Verify submission").click();
  await confirm("Verify submission");
  await expect(page.getByText("1 of 1 verified")).toBeVisible();
  await button("Upload staff record").click();
  await picker.setInputFiles(files[0]!);
  await confirm("Upload staff record");
  await button("Share with client").click();
  await confirm("Share with client");
  await page.goto("/portal/documents");
  await expect(
    page.getByRole("heading", { name: "Contract", exact: true }),
  ).toBeVisible();
  await captureAccount(page, info, "documents");
  await page.goto("/ar/portal/documents");
  await expect(
    page.getByRole("heading", { level: 1, name: "مستنداتي" }),
  ).toBeVisible();
  await captureAccount(page, info, "documents-ar");
  await page.goto(first);
  await button("Withdraw access").click();
  await confirm("Withdraw access");
  await page.goto("/portal/documents");
  await expect(
    page.getByRole("heading", { name: "Contract", exact: true }),
  ).toHaveCount(0);
  const second = await linkedLead();
  await page.goto("/portal/documents");
  await button("Share this version").click();
  await confirm("Share this version");
  await expect(button("Revoke access")).toHaveCount(2);
  await button("Revoke access").first().click();
  await confirm("Revoke access");
  await expect(button("Revoke access")).toHaveCount(1);
  await expect(page.getByText("Awaiting upload", { exact: true })).toHaveCount(
    1,
  );
  await page.goto(second);
  await button("Cancel request").click();
  await confirm("Cancel request");
  await expect(
    page.getByRole("article").getByText("Cancelled", { exact: true }),
  ).toBeVisible();
});
