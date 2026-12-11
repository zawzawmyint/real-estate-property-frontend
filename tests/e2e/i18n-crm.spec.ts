import { createHash, randomUUID } from "node:crypto";
import { expect, test, request, type Page } from "@playwright/test";
import english from "../../messages/en/crm.json" with { type: "json" };
import arabic from "../../messages/ar/crm.json" with { type: "json" };
import publicArabic from "../../messages/ar/public.json" with { type: "json" };
import commonArabic from "../../messages/ar/common.json" with { type: "json" };
import { createReviewedLead } from "../fixtures/create-lead";
import { signInDataToolsStaff } from "../fixtures/data-tools-staff";
import { capturePortalZoom } from "../fixtures/client-portal-zoom";

test.skip(
  !process.env.STAFF_E2E_PASSWORD,
  "Requires disposable staff fixtures.",
);
test.setTimeout(240_000);
const headers = { Origin: "http://localhost:3100" };
const api = "/api/v1/staff/deals";
const control = "http://127.0.0.1:4312/_e2e/rules";
const signIn = (page: Page, role: "manager" | "agent" | "admin") =>
  signInDataToolsStaff(page, "arabic-english-support", role);

function ar(source: string) {
  const entry = Object.entries(english).find(([, value]) => value === source);
  if (!entry) throw new Error(`Missing reviewed CRM label: ${source}`);
  const translated = arabic[entry[0] as keyof typeof arabic];
  expect(translated).toMatch(/[\u0600-\u06ff]/);
  return translated;
}

async function switchLanguage(page: Page, locale: "en" | "ar") {
  const account = page
    .getByRole("button", {
      name: locale === "en" ? ar("Staff account") : "Staff account",
      exact: true,
    })
    .filter({ visible: true });
  if (!(await account.isVisible())) {
    const menu = page
      .getByRole("button", {
        name: locale === "en" ? commonArabic.menu : "Menu",
        exact: true,
      })
      .filter({ visible: true });
    if (await menu.isVisible()) await menu.click();
  }
  await account.click({ timeout: 10_000 });
  await page
    .getByRole("button", {
      name: locale === "en" ? commonArabic.switchLanguage : "Switch to Arabic",
      exact: true,
    })
    .click();
  // A cancelled or guarded switch leaves both mobile menu layers open.
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
}

async function seedDeal(page: Page) {
  const agent = await signIn(page, "agent");
  await signIn(page, "manager");
  const title = "Original property snapshot " + randomUUID().slice(0, 8);
  const createdProperty = await page.request.post("/api/v1/staff/properties", {
    headers,
    data: { title, titleAr: "عقار للاختبار", purpose: "sale" },
  });
  expect(createdProperty.status(), await createdProperty.text()).toBe(201);
  const propertyId = (await createdProperty.json()).id as string;
  const createdLead = await createReviewedLead(page.request, {
    headers,
    data: {
      submissionId: randomUUID(),
      name: "Original lead snapshot " + randomUUID().slice(0, 8),
      phone: "+971 50 123 4567",
      purpose: "sale",
      source: "call",
      propertyId,
      assignedAgentId: agent.id,
    },
  });
  expect(createdLead.status(), await createdLead.text()).toBe(201);
  const lead = (await createdLead.json()) as { id: string; version: number };
  const won = await page.request.patch(`/api/v1/staff/leads/${lead.id}/stage`, {
    headers,
    data: { expectedVersion: lead.version, stage: "won" },
  });
  expect(won.status(), await won.text()).toBe(200);
  const createdDeal = await page.request.post(api, {
    headers,
    data: {
      submissionId: randomUUID(),
      leadId: lead.id,
      expectedLeadVersion: (await won.json()).version,
      propertyId,
      agentId: agent.id,
      purpose: "sale",
      closedOn: "2025-01-02",
      dealValueFils: 45000000,
      commissionFils: 2000000,
      agentShareBps: 5000,
    },
  });
  expect(createdDeal.status(), await createdDeal.text()).toBe(201);
  return { dealId: (await createdDeal.json()).dealId as string, title };
}

async function loseReceiptResponse(page: Page, dealId: string) {
  const session = (await page.context().cookies()).find(
    (cookie) => cookie.name === "agency.session",
  );
  if (!session) throw new Error("Expected signed staff session");
  const response = await page.request.post(control, {
    data: {
      sessionDigest: createHash("sha256")
        .update(decodeURIComponent(session.value))
        .digest("hex"),
      method: "POST",
      path: `${api}/${dealId}/receipts`,
      loseResponse: true,
    },
  });
  expect(response.status(), await response.text()).toBe(201);
  const rule = `${control}/${(await response.json()).id}`;
  expect((await page.request.post(rule + "/release")).status()).toBe(200);
  return () => page.request.delete(rule);
}

test("staff modules switch between reviewed English and Arabic with RTL reflow", async ({
  page,
}, info) => {
  await signIn(page, "manager");
  const modules: [string, string, string][] = [
    ["/crm", "Agency overview", ar("Agency overview")],
    ["/crm/properties", "Properties", publicArabic.inventoryPage.title],
    ["/crm/leads", "Leads", ar("Leads")],
    ["/crm/leads/pipeline", "Sales pipeline", ar("Sales pipeline")],
    ["/crm/viewings", "Viewings", ar("Viewings")],
    ["/crm/tasks", "Tasks", ar("Tasks")],
    ["/crm/commissions", "Commissions", ar("Commissions")],
    ["/crm/reports/agents", "Agent performance", ar("Agent performance")],
    ["/crm/activity-log", "Activity log", ar("Activity log")],
  ];
  const runtimeErrors: string[] = [];
  page.on("pageerror", (error) => runtimeErrors.push(error.message));
  page.on("console", (message) => {
    if (
      /MISSING_MESSAGE|hydration|didn't match|did not match/i.test(
        message.text(),
      )
    )
      runtimeErrors.push(message.text());
  });
  for (const [path, englishHeading, arabicHeading] of modules) {
    await page.goto(path);
    await expect(
      page.getByRole("heading", { name: englishHeading, exact: true }),
    ).toBeVisible();
    await switchLanguage(page, "ar");
    await expect(page).toHaveURL(new RegExp(`/ar${path}$`));
    await expect(page.locator("html")).toHaveAttribute("lang", "ar");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(
      page.getByRole("heading", { name: arabicHeading, exact: true }),
    ).toBeVisible();
    await expect(page.locator("main")).not.toContainText(
      /MISSING_MESSAGE|crm\.[a-zA-Z]+/,
    );
  }
  await page.goto("/ar/crm");
  await expect(
    page.getByRole("heading", { name: ar("Agency overview"), exact: true }),
  ).toBeVisible();
  for (const width of [1440, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    await expect
      .poll(() =>
        page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      )
      .toBe(true);
    await page.screenshot({
      path: info.outputPath(`arabic-crm-${width}.png`),
      fullPage: true,
    });
  }
  expect(runtimeErrors).toEqual([]);
  if (info.project.name === "desktop")
    await capturePortalZoom(
      page,
      info.outputPath("arabic-crm-native-200-percent.png"),
    );
});

test("Arabic property fields survive cancelled language change and save without changing English", async ({
  page,
}) => {
  await signIn(page, "manager");
  const title = "Bilingual edit " + randomUUID().slice(0, 8);
  const response = await page.request.post("/api/v1/staff/properties", {
    headers,
    data: {
      title,
      purpose: "sale",
      titleAr: "العنوان الأصلي",
      descriptionAr: "الوصف الأصلي",
    },
  });
  expect(response.status(), await response.text()).toBe(201);
  const id = (await response.json()).id as string;
  const path = `/crm/properties/${id}/edit`;
  await page.goto("/ar" + path);
  const arabicTitle = page.getByLabel(publicArabic.propertyFields.titleAr, {
    exact: true,
  });
  const draft = "عنوان عربي محفوظ " + randomUUID().slice(0, 8);
  await arabicTitle.fill(draft);
  let confirmations = 0;
  page.once("dialog", async (dialog) => {
    confirmations++;
    expect(dialog.message()).toBe(commonArabic.discard);
    await dialog.dismiss();
  });
  await switchLanguage(page, "en");
  expect(confirmations).toBe(1);
  await expect(page).toHaveURL(new RegExp(`/ar${path}$`));
  await expect(arabicTitle).toHaveValue(draft);
  expect(
    (await page.context().cookies()).find(
      (cookie) => cookie.name === "NEXT_LOCALE",
    )?.value,
  ).toBe("ar");
  // Dismiss the account popup before saving the preserved form.
  await page.keyboard.press("Escape");
  await page
    .getByRole("button", {
      name: publicArabic.propertyLifecycle.save,
      exact: true,
    })
    .click();
  await expect
    .poll(
      async () =>
        (
          await (
            await page.request.get(`/api/v1/staff/properties/${id}`)
          ).json()
        ).titleAr,
    )
    .toBe(draft);
  const saved = await (
    await page.request.get(`/api/v1/staff/properties/${id}`)
  ).json();
  expect(saved).toMatchObject({
    title,
    titleAr: draft,
    descriptionAr: "الوصف الأصلي",
  });
  await switchLanguage(page, "en");
  await expect(page).toHaveURL(new RegExp(`${path}$`));
  await expect(page.getByLabel("Arabic title", { exact: true })).toHaveValue(
    draft,
  );
  await page
    .getByLabel("Arabic title", { exact: true })
    .fill("تغييرات للتجاهل");
  page.once("dialog", async (dialog) => {
    confirmations++;
    await dialog.accept();
  });
  await switchLanguage(page, "ar");
  await expect(page).toHaveURL(new RegExp(`/ar${path}$`));
  expect(confirmations).toBe(2);
  await expect(
    page.getByLabel(publicArabic.propertyFields.titleAr, { exact: true }),
  ).toHaveValue(draft);
});

test("Arabic receipt replay retains its submission and produces exactly one financial entry", async ({
  page,
}) => {
  test.skip(
    process.env.STAFF_E2E_DEAL_COMMISSIONS !== "1",
    "Requires financial fixtures.",
  );
  const { dealId } = await seedDeal(page);
  await page.goto(`/ar/crm/commissions/${dealId}`);
  await page
    .getByRole("button", { name: ar("Record receipt"), exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel(ar("Amount (AED)"), { exact: true }).fill("١٠٠٠٠٫٠١");
  const removeRule = await loseReceiptResponse(page, dealId);
  try {
    await dialog
      .getByRole("button", { name: ar("Record receipt"), exact: true })
      .click();
    await expect(
      dialog.getByText(
        ar(
          "Your values are still here. Check the saved record before retrying.",
        ),
        { exact: true },
      ),
    ).toBeVisible();
  } finally {
    await removeRule();
  }
  await dialog
    .getByRole("button", { name: ar("Check saved record"), exact: true })
    .click();
  await expect(
    dialog
      .getByRole("status")
      .or(dialog.getByRole("alert"))
      .filter({ hasText: "10,000.01" })
      .first(),
  ).toBeVisible();
  const committed = await (await page.request.get(`${api}/${dealId}`)).json();
  expect(committed.entries).toHaveLength(1);
  await dialog
    .getByRole("button", { name: ar("Retry same submission"), exact: true })
    .click();
  await expect(dialog).toHaveCount(0);
  await expect(
    page.getByText(ar("Partially received"), { exact: true }),
  ).toBeVisible();
  const replayed = await (await page.request.get(`${api}/${dealId}`)).json();
  expect(replayed).toEqual(committed);
  expect(replayed.collectedFils).toBe(1000001);
  expect(replayed.entries[0]).toMatchObject({
    kind: "receipt",
    amountFils: 1000001,
  });
});

test("Arabic receipt recovery preserves exact money and blocks switching after unresolved dialog closes", async ({
  page,
}) => {
  test.skip(
    process.env.STAFF_E2E_DEAL_COMMISSIONS !== "1",
    "Requires financial fixtures.",
  );
  const { dealId, title } = await seedDeal(page);
  const before = await (await page.request.get(`${api}/${dealId}`)).json();
  await page.goto(`/ar/crm/commissions/${dealId}`);
  await expect(
    page.getByRole("heading", { name: title, exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: ar("Record receipt"), exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel(ar("Amount (AED)"), { exact: true }).fill("١٠٠٠٠٫٠١");
  const removeRule = await loseReceiptResponse(page, dealId);
  try {
    await dialog
      .getByRole("button", { name: ar("Record receipt"), exact: true })
      .click();
    await expect(
      dialog.getByText(
        ar(
          "Your values are still here. Check the saved record before retrying.",
        ),
        { exact: true },
      ),
    ).toBeVisible();
    await expect(
      dialog.getByRole("button", { name: ar("Retry same submission") }),
    ).toHaveCount(0);
    await dialog
      .getByRole("button", { name: ar("Check saved record"), exact: true })
      .click();
    await expect(
      dialog.getByRole("button", { name: ar("Retry same submission") }),
    ).toBeVisible();
    await dialog
      .getByRole("button", { name: ar("Close and review later"), exact: true })
      .click();
    await expect(dialog).toHaveCount(0);
    await expect(
      page.getByText(
        ar(
          "The last change could not be confirmed. Refresh and check the financial history before recording another change.",
        ),
        { exact: true },
      ),
    ).toBeVisible();
    await switchLanguage(page, "en");
    await expect(page).toHaveURL(new RegExp(`/ar/crm/commissions/${dealId}$`));
    expect(
      (await page.context().cookies()).find(
        (cookie) => cookie.name === "NEXT_LOCALE",
      )?.value,
    ).toBe("ar");
  } finally {
    await removeRule();
  }
  await page.keyboard.press("Escape");
  await page
    .getByRole("button", { name: ar("Refresh saved deal"), exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: ar("Financial history"), exact: true }),
  ).toBeVisible();
  const after = await (await page.request.get(`${api}/${dealId}`)).json();
  expect(after).toMatchObject({
    collectedFils: 1000001,
    paidFils: 0,
    commissionFils: before.commissionFils,
    dealValueFils: before.dealValueFils,
    property: before.property,
    leadLabel: before.leadLabel,
  });
  expect(after.entries).toHaveLength(1);
  expect(after.entries[0]).toMatchObject({
    kind: "receipt",
    amountFils: 1000001,
  });
  await expect(
    page.getByRole("button", { name: ar("Record receipt"), exact: true }),
  ).toBeEnabled();
  await switchLanguage(page, "en");
  await expect
    .poll(() => new URL(page.url()).pathname)
    .toBe(`/crm/commissions/${dealId}`);
  await expect(
    page.getByText("AED 10,000.01", { exact: true }).first(),
  ).toBeVisible();
  const englishRead = await (await page.request.get(`${api}/${dealId}`)).json();
  expect(englishRead).toEqual(after);
});

test("Arabic stale-account financial submission is denied without changing saved terms", async ({
  page,
}) => {
  test.skip(
    process.env.STAFF_E2E_DEAL_COMMISSIONS !== "1",
    "Requires financial fixtures.",
  );
  const { dealId } = await seedDeal(page);
  const before = await (await page.request.get(`${api}/${dealId}`)).json();
  await page.goto(`/ar/crm/commissions/${dealId}/edit`);
  await page.getByLabel(ar("Agent share (%)"), { exact: true }).fill("٤٥");
  const other = await request.newContext({ baseURL: "http://localhost:3100" });
  try {
    const signedIn = await other.post("/api/v1/auth/sign-in/email", {
      headers,
      data: {
        email: `e2e-arabic-english-support-${test.info().project.name}-admin@example.com`,
        password: process.env.STAFF_E2E_PASSWORD,
        rememberMe: true,
      },
    });
    expect(signedIn.status()).toBe(200);
    await page
      .context()
      .addCookies(
        (await other.storageState()).cookies.filter(
          (cookie) => cookie.name === "agency.session",
        ),
      );
  } finally {
    await other.dispose();
  }
  await page
    .getByRole("button", { name: ar("Save terms"), exact: true })
    .click();
  await expect(
    page.getByText(
      ar("Your staff session changed. Reload the page before continuing."),
      { exact: true },
    ),
  ).toBeVisible();
  expect(await (await page.request.get(`${api}/${dealId}`)).json()).toEqual(
    before,
  );
});
