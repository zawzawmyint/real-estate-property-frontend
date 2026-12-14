import { randomUUID } from "node:crypto";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { createReviewedLead } from "../fixtures/create-lead";
import { signInDataToolsStaff } from "../fixtures/data-tools-staff";
import { capturedPortalLink } from "../fixtures/client-portal-mail";
import enCommon from "../../messages/en/common.json" with { type: "json" };
import arCommon from "../../messages/ar/common.json" with { type: "json" };
import enCrm from "../../messages/en/crm.json" with { type: "json" };
import arCrm from "../../messages/ar/crm.json" with { type: "json" };
import arPortal from "../../messages/ar/portal.json" with { type: "json" };

test.skip(!process.env.STAFF_E2E_PASSWORD, "Requires disposable fixtures.");
test.setTimeout(180_000);
const headers = { Origin: "http://localhost:3100" };
function ar(source: string) {
  const key = Object.entries(enCrm).find(([, value]) => value === source)?.[0];
  if (!key) throw new Error("Missing CRM label: " + source);
  return arCrm[key as keyof typeof arCrm];
}
async function box(locator: Locator) {
  const result = await locator.boundingBox();
  if (!result) throw new Error("Control is not visible.");
  return result;
}
async function headerRow(page: Page, arabic: boolean) {
  const labels = arabic ? arCommon : enCommon;
  const header = page.locator("header.public-header");
  const brand = await box(
    header.getByRole("link", { name: labels.homeLabel, exact: true }),
  );
  const language = await box(
    header.getByRole("button", { name: labels.switchLanguage, exact: true }),
  );
  expect(
    Math.abs(brand.y + brand.height / 2 - language.y - language.height / 2),
  ).toBeLessThan(2);
  expect((await box(header)).height).toBeLessThanOrEqual(82);
  await expect
    .poll(() =>
      page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    )
    .toBe(true);
}
async function openAccount(page: Page, arabic = false) {
  const account = page
    .getByRole("button", {
      name: arabic ? ar("Staff account") : "Staff account",
      exact: true,
    })
    .filter({ visible: true });
  if (!(await account.isVisible()))
    await page
      .getByRole("button", {
        name: arabic ? arCommon.menu : enCommon.menu,
        exact: true,
      })
      .click();
  await account.click();
}

test("language controls form compact public navigation in English and Arabic", async ({
  page,
}, info) => {
  for (const width of [1440, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    const header = page.locator("header.public-header");
    await expect(
      header.getByRole("button", { name: enCommon.switchLanguage }),
    ).toBeEnabled();
    await headerRow(page, false);
    if (width < 1024) {
      await header
        .getByRole("button", { name: enCommon.menu, exact: true })
        .click();
      await expect(page.getByRole("dialog")).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog")).toHaveCount(0);
    } else {
      const nav = await box(
        header.getByRole("navigation", { name: enCommon.mainNav }),
      );
      expect(
        (
          await box(
            header.getByRole("button", { name: enCommon.switchLanguage }),
          )
        ).x,
      ).toBeGreaterThan(nav.x + nav.width);
    }
    await page.screenshot({
      path: info.outputPath(`compact-public-en-${width}.png`),
    });
    await header.getByRole("button", { name: enCommon.switchLanguage }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", "ar");
    await headerRow(page, true);
    await page.screenshot({
      path: info.outputPath(`compact-public-ar-${width}.png`),
    });
    await header.getByRole("button", { name: arCommon.switchLanguage }).click();
    await expect.poll(() => new URL(page.url()).pathname).toBe("/");
  }
});

test("portal and staff language actions have deliberate compact placement", async ({
  page,
}, info) => {
  await page.goto("/portal/login");
  await expect(
    page.getByRole("button", { name: enCommon.switchLanguage }),
  ).toHaveCount(1);
  await page.goto("/login");
  const panel = page.getByRole("region", { name: "Sign in to your workspace" });
  const language = panel.getByRole("button", { name: enCommon.switchLanguage });
  await expect(language).toBeEnabled();
  expect((await box(language)).y).toBeLessThan(
    (await box(panel.locator("form"))).y,
  );
  await expect(
    panel
      .locator("form")
      .getByRole("button", { name: enCommon.switchLanguage }),
  ).toHaveCount(0);
  await page.screenshot({
    path: info.outputPath("compact-staff-login.png"),
    fullPage: true,
  });

  const email = `compact-${randomUUID()}@example.com`,
    password = "Test-only portal password 17!";
  const registered = await page.request.post(
    "/api/v1/client-auth/sign-up/email",
    {
      headers,
      data: {
        name: "Compact portal client",
        email,
        password,
        callbackURL: headers.Origin + "/portal/verify-email",
      },
    },
  );
  expect(registered.status()).toBe(200);
  const verification = new URL(
    await capturedPortalLink(page.request, email, "/portal/verify-email"),
  );
  const token = new URLSearchParams(verification.hash.slice(1)).get("token")!;
  const verified = await page.request.get(
    "/api/v1/client-auth/verify-email?token=" + encodeURIComponent(token),
  );
  expect(verified.ok()).toBe(true);
  const signedIn = await page.request.post(
    "/api/v1/client-auth/sign-in/email",
    { headers, data: { email, password } },
  );
  expect(signedIn.ok()).toBe(true);
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto("/ar/portal/saved-properties");
  const nav = page.getByRole("navigation", {
    name: arPortal.navigation.account,
  });
  const saved = await box(
    nav.getByRole("link", { name: arPortal.navigation.saved, exact: true }),
  );
  const viewings = await box(
    nav.getByRole("link", { name: arPortal.navigation.viewings, exact: true }),
  );
  const signOut = await box(
    nav.getByRole("button", { name: arPortal.navigation.signOut, exact: true }),
  );
  expect(Math.abs(saved.y - viewings.y)).toBeLessThan(2);
  expect(Math.abs(saved.y - signOut.y)).toBeLessThan(2);
  await headerRow(page, true);
  await page.screenshot({
    path: info.outputPath("compact-portal-ar-320.png"),
    fullPage: true,
  });

  await signInDataToolsStaff(page, "arabic-english-support", "manager");
  await page.goto("/crm");
  await openAccount(page);
  const menu = page.getByRole("region", { name: "Staff account", exact: true });
  const menuLanguage = menu.getByRole("button", {
    name: enCommon.switchLanguage,
  });
  await expect(
    menuLanguage.getByText(enCommon.language, { exact: true }),
  ).toBeVisible();
  expect(
    Math.abs(
      (await box(menuLanguage)).width -
        (await box(menu.getByRole("button", { name: "Sign out", exact: true })))
          .width,
    ),
  ).toBeLessThanOrEqual(2);
  await page.screenshot({
    path: info.outputPath("compact-staff-account-en-320.png"),
  });
  await menuLanguage.click();
  await expect.poll(() => new URL(page.url()).pathname).toBe("/ar/crm");
  await openAccount(page, true);
  await expect(
    page
      .getByRole("region", { name: ar("Staff account"), exact: true })
      .getByText(arCommon.language, { exact: true }),
  ).toBeVisible();
  await page.screenshot({
    path: info.outputPath("compact-staff-account-ar-320.png"),
  });
});

test("Arabic viewing titles keep their annotations when properties are reselected", async ({
  page,
}, info) => {
  const agent = await signInDataToolsStaff(
    page,
    "arabic-english-support",
    "agent",
  );
  await signInDataToolsStaff(page, "arabic-english-support", "manager");
  const response = await page.request.get(
    "/api/v1/staff/properties?publishingState=published&availability=available&pageSize=48",
  );
  expect(response.ok()).toBe(true);
  const items = (await response.json()).items as {
    id: string;
    title: string;
    purpose: string;
  }[];
  expect(items.length).toBeGreaterThan(1);
  const [arabic, english] = items as [
    (typeof items)[number],
    (typeof items)[number],
  ];
  const title = "عقار للمعاينة " + randomUUID().slice(0, 8);
  for (const [property, titleAr] of [
    [arabic, title],
    [english, null],
  ] as const) {
    const patched = await page.request.patch(
      `/api/v1/staff/properties/${property.id}`,
      { headers, data: { titleAr } },
    );
    expect(patched.ok()).toBe(true);
  }
  const created = await createReviewedLead(page.request, {
    headers,
    data: {
      submissionId: randomUUID(),
      name: "Booking " + randomUUID().slice(0, 8),
      email: randomUUID() + "@example.com",
      purpose: arabic.purpose,
      source: "call",
      propertyId: arabic.id,
      assignedAgentId: agent.id,
    },
  });
  expect(created.status()).toBe(201);
  await page.goto(`/ar/crm/viewings/new?leadId=${(await created.json()).id}`);
  const summary = page
    .getByRole("heading", { name: ar("Booking summary"), exact: true })
    .locator("..");
  await expect(summary.getByText(title, { exact: true })).toHaveAttribute(
    "lang",
    "ar",
  );
  await page.getByRole("radio", { name: english.title, exact: true }).check();
  await expect(
    summary.getByText(english.title, { exact: true }),
  ).toHaveAttribute("lang", "en");
  await expect(
    summary.getByText(english.title, { exact: true }),
  ).toHaveAttribute("dir", "ltr");
  await page.getByRole("radio", { name: title, exact: true }).check();
  const row = page
    .locator('input[name="booking-property"]:checked')
    .locator("xpath=..");
  await expect(row.getByText(title, { exact: true })).toHaveAttribute(
    "lang",
    "ar",
  );
  await expect(summary.getByText(title, { exact: true })).toHaveAttribute(
    "dir",
    "rtl",
  );
  await page.screenshot({
    path: info.outputPath("compact-booking-ar.png"),
    fullPage: true,
  });
});
