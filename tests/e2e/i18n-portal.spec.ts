import { randomUUID } from "node:crypto";
import { test, expect } from "@playwright/test";
import ar from "../../messages/ar/portal.json" with { type: "json" };
import { capturedPortalLink } from "../fixtures/client-portal-mail";
import { createReviewedLead } from "../fixtures/create-lead";
import { capturePortalZoom } from "../fixtures/client-portal-zoom";

test("Arabic client registers, verifies, saves and accepts an assigned Agent's viewing invitation", async ({
  page,
  browser,
}, info) => {
  test.skip(
    process.env.STAFF_E2E_CLIENT_PORTAL !== "1",
    "Requires disposable portal and captured SMTP.",
  );
  test.setTimeout(180_000);
  const origin = "http://localhost:3100",
    headers = { Origin: origin };
  const email = "arabic-portal-" + randomUUID() + "@example.com",
    password = "Test-only portal password 17!";
  await page.setExtraHTTPHeaders({
    "x-e2e-client-ip":
      info.project.name === "desktop" ? "192.0.2.221" : "192.0.2.222",
  });
  await page.goto("/ar/portal/register");
  await page.getByLabel(ar.auth.name, { exact: true }).fill("عميل تجريبي");
  await page.getByLabel(ar.auth.email, { exact: true }).fill(email);
  await page.getByLabel(ar.auth.password, { exact: true }).fill(password);
  await page
    .getByRole("button", { name: ar.auth.register, exact: true })
    .click();
  await expect(
    page.getByText(ar.auth.registered, { exact: true }),
  ).toBeVisible();
  await page.goto(
    await capturedPortalLink(page.request, email, "/portal/verify-email"),
  );
  await expect(page.locator("html")).toHaveAttribute("lang", "ar");
  await page
    .getByRole("button", { name: ar.security.verify, exact: true })
    .click();
  await expect(
    page.getByText(ar.security.verified, { exact: true }),
  ).toBeVisible();
  await page.goto("/ar/portal/login");
  await page.getByLabel(ar.auth.email, { exact: true }).fill(email);
  await page.getByLabel(ar.auth.password, { exact: true }).fill(password);
  await page.getByRole("button", { name: ar.auth.login, exact: true }).click();
  await expect(
    page.getByRole("heading", { name: ar.saved.title, exact: true }),
  ).toBeVisible();
  const listing = (
    await (
      await page.request.get("/api/v1/properties?purpose=sale&pageSize=1")
    ).json()
  ).items[0] as { id: string; title: string };
  await page.goto("/ar/properties/" + listing.id);
  await page.getByRole("button", { name: ar.save.save, exact: true }).click();
  await expect(
    page.getByRole("button", { name: ar.save.remove, exact: true }),
  ).toBeEnabled();
  await page.goto("/ar/portal/saved-properties");
  await expect(
    page.getByRole("heading", { name: listing.title, exact: true }),
  ).toBeVisible();
  const staff = await browser.newContext({
    ...info.project.use,
    baseURL: origin,
  });
  try {
    const signIn = async (role: "agent" | "manager") => {
      const response = await staff.request.post("/api/v1/auth/sign-in/email", {
        headers,
        data: {
          email: `e2e-arabic-english-support-${info.project.name}-${role}@example.com`,
          password: process.env.STAFF_E2E_PASSWORD,
          rememberMe: true,
        },
      });
      expect(response.status()).toBe(200);
      return (
        await (await staff.request.get("/api/v1/auth/get-session")).json()
      ).user as { id: string };
    };
    const agent = await signIn("agent");
    await signIn("manager");
    const created = await createReviewedLead(staff.request, {
      headers,
      data: {
        submissionId: randomUUID(),
        name: "عميل دعوة " + randomUUID().slice(0, 8),
        email,
        purpose: "sale",
        source: "call",
        assignedAgentId: agent.id,
      },
    });
    expect(created.status()).toBe(201);
    const lead = await created.json();
    const start = Date.now() + 172800000;
    const booking = await staff.request.post("/api/v1/staff/viewings", {
      headers,
      data: {
        submissionId: randomUUID(),
        leadId: lead.id,
        expectedLeadVersion: lead.version,
        propertyId: listing.id,
        startsAt: new Date(start).toISOString(),
        endsAt: new Date(start + 3600000).toISOString(),
      },
    });
    expect(booking.status()).toBe(201);
    await signIn("agent");
    const agentPage = await staff.newPage();
    await agentPage.goto("/ar/crm/leads/" + lead.id);
    await agentPage
      .getByRole("button", { name: ar.connection.invite, exact: true })
      .click();
    await expect(
      agentPage.getByText(ar.connection.sent, { exact: true }),
    ).toBeVisible();
    await expect(
      agentPage.getByText(ar.connection.expires, { exact: false }),
    ).toBeVisible();
    await page.goto(
      await capturedPortalLink(
        page.request,
        email,
        "/portal/invitations/accept",
      ),
    );
    await expect(page.locator("html")).toHaveAttribute("lang", "ar");
    await page
      .getByRole("button", { name: ar.security.confirm, exact: true })
      .click();
    await expect(
      page.getByText(ar.security.connected, { exact: true }),
    ).toBeVisible();
    await page
      .getByRole("link", { name: ar.security.viewings, exact: true })
      .click();
    await expect(
      page.getByRole("heading", { name: listing.title, exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", {
        name: /reschedule|cancel viewing|book|إلغاء المعاينة|تغيير الموعد/,
      }),
    ).toHaveCount(0);
    expect(
      (await page.request.get("/api/v1/staff/leads/" + lead.id)).status(),
    ).toBe(401);
    await page.screenshot({
      path: info.outputPath("arabic-client-viewings.png"),
      fullPage: true,
    });
    if (info.project.name === "desktop") {
      const original = page.viewportSize()!;
      for (const width of [1440, 768, 390, 320]) {
        await page.setViewportSize({ width, height: original.height });
        await expect
          .poll(() =>
            page.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth,
            ),
          )
          .toBe(true);
        await page.screenshot({
          path: info.outputPath(`arabic-client-viewings-${width}.png`),
          fullPage: true,
        });
      }
      await page.setViewportSize(original);
      await capturePortalZoom(
        page,
        info.outputPath("arabic-client-viewings-native-200.png"),
      );
    }
    await page.goto("/ar/portal/viewings?scope=history&page=1");
    await expect(
      page.getByRole("heading", { name: ar.results.emptyHistory, exact: true }),
    ).toBeVisible();
    await page
      .getByRole("banner")
      .getByRole("button", { name: "التبديل إلى الإنجليزية", exact: true })
      .click();
    await expect
      .poll(() => new URL(page.url()).pathname)
      .toBe("/portal/viewings");
    expect(new URL(page.url()).searchParams.get("scope")).toBe("history");
    expect(new URL(page.url()).searchParams.get("page")).toBe("1");
  } finally {
    await staff.close();
  }
});
