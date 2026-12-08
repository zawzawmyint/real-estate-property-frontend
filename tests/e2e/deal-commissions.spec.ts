import { createHash, randomUUID } from "node:crypto";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { createReviewedLead } from "../fixtures/create-lead";
import { signInDataToolsStaff } from "../fixtures/data-tools-staff";
import { capturePortalZoom as captureBrowserZoom } from "../fixtures/client-portal-zoom";

test.skip(
  process.env.STAFF_E2E_DEAL_COMMISSIONS !== "1",
  "Uses disposable deal commission staff and financial fixtures.",
);
test.setTimeout(180_000);
const headers = { Origin: "http://localhost:3100" };
const api = "/api/v1/staff/deals";
const crm = "/crm/commissions";
const control = "http://127.0.0.1:4312/_e2e/rules";
const signIn = (
  page: Page,
  role: "manager" | "admin" | "agent",
  account?: string,
) => signInDataToolsStaff(page, "deal-commissions", role, account);

async function captureLayout(page: Page, info: TestInfo, name: string) {
  const original = page.viewportSize();
  try {
    const widths =
      info.project.name === "desktop"
        ? [1440, 768, 390, 320]
        : [original!.width];
    for (const width of widths) {
      await page.setViewportSize({ width, height: original?.height ?? 900 });
      await expect
        .poll(() =>
          page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        )
        .toBe(true);
      if (name === "commission-list") {
        if (width < 1280) {
          await expect(
            page.getByRole("list", { name: "Deal commissions" }),
          ).toBeVisible();
          await expect(
            page.getByRole("table", { name: "Deal commissions" }),
          ).toHaveCount(0);
        } else {
          await expect(
            page.getByRole("table", { name: "Deal commissions" }),
          ).toBeVisible();
        }
      }
      await page.screenshot({
        path: info.outputPath(`${name}-${width}.png`),
        fullPage: true,
      });
    }
  } finally {
    if (original) await page.setViewportSize(original);
  }
}

async function ruleFor(page: Page, rule: object) {
  const session = (await page.context().cookies()).find(
    (cookie) => cookie.name === "agency.session",
  );
  if (!session) throw new Error("Expected a signed staff session");
  const response = await page.request.post(control, {
    data: {
      sessionDigest: createHash("sha256")
        .update(decodeURIComponent(session.value))
        .digest("hex"),
      ...rule,
    },
  });
  expect(response.status(), await response.text()).toBe(201);
  const ruleUrl = control + "/" + (await response.json()).id;
  expect((await page.request.post(ruleUrl + "/release")).status()).toBe(200);
  return () => page.request.delete(ruleUrl);
}

async function fixture(page: Page) {
  const agent = await signIn(page, "agent");
  await signIn(page, "manager");
  const title = "Commission property " + randomUUID().slice(0, 8);
  const property = await page.request.post("/api/v1/staff/properties", {
    headers,
    data: { title, purpose: "sale" },
  });
  expect(property.status(), await property.text()).toBe(201);
  const propertyId = (await property.json()).id as string;
  const name = "Commission lead " + randomUUID().slice(0, 8);
  const lead = await createReviewedLead(page.request, {
    headers,
    data: {
      submissionId: randomUUID(),
      name,
      phone: "+971 50 123 4567",
      purpose: "sale",
      source: "call",
      propertyId,
      assignedAgentId: agent.id,
    },
  });
  expect(lead.status(), await lead.text()).toBe(201);
  const created = (await lead.json()) as { id: string; version: number };
  const won = await page.request.patch(
    `/api/v1/staff/leads/${created.id}/stage`,
    {
      headers,
      data: { expectedVersion: created.version, stage: "won" },
    },
  );
  expect(won.status(), await won.text()).toBe(200);
  const leadVersion = (await won.json()).version as number;
  return { leadId: created.id, leadVersion, agent, propertyId, title, name };
}

async function seedDeal(page: Page, data: Awaited<ReturnType<typeof fixture>>) {
  const creation = await page.request.post(api, {
    headers,
    data: {
      submissionId: randomUUID(),
      leadId: data.leadId,
      expectedLeadVersion: data.leadVersion,
      propertyId: data.propertyId,
      agentId: data.agent.id,
      purpose: "sale",
      closedOn: "2025-01-02",
      dealValueFils: 45000000,
      commissionFils: 2000000,
      agentShareBps: 5000,
    },
  });
  expect(creation.status(), await creation.text()).toBe(201);
  return (await creation.json()) as { dealId: string; version: number };
}

async function fillTerms(page: Page, commission = "20000") {
  await page.getByLabel("Actual deal value (AED)").fill("450000");
  await page.getByLabel("Closing date").fill("2025-01-02");
  await page.getByLabel("Agency commission (AED)").fill(commission);
  await page.getByLabel("Agent share (%)").fill("50");
}

async function openEntry(
  page: Page,
  kind: "receipt" | "payment",
  amount: string,
) {
  await page
    .getByRole("button", {
      name: kind === "receipt" ? "Record receipt" : "Record agent payment",
      exact: true,
    })
    .click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Amount (AED)").fill(amount);
  return dialog.getByRole("button", {
    name: kind === "receipt" ? "Record receipt" : "Record payment",
    exact: true,
  });
}

async function voidEntry(page: Page, label: string, reason: string) {
  await page
    .getByRole("listitem")
    .filter({ hasText: label })
    .getByRole("button", { name: "Void entry" })
    .click();
  const confirmation = page.getByRole("alertdialog");
  await confirmation.getByLabel("Reason").fill(reason);
  await confirmation
    .getByRole("button", { name: "Confirm void entry" })
    .click();
  await expect(confirmation).toHaveCount(0);
  await expect(page.getByText(reason, { exact: false })).toBeVisible();
}

test("Won lead, receipt thresholds, payment, correction, replacement and Agent visibility", async ({
  page,
}, info) => {
  const { leadId, title, agent, leadVersion } = await fixture(page);
  expect(
    (await (await page.request.get(`${api}/by-lead/${leadId}`)).json()).deal,
  ).toBeNull();
  const stopLookupOutage = await ruleFor(page, {
    method: "GET",
    path: `${api}/by-lead/${leadId}`,
    status: 503,
  });
  try {
    await page.goto(`/crm/leads/${leadId}`);
    await expect(
      page.getByRole("button", { name: "Retry deal lookup" }),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: "Record deal" })).toHaveCount(
      0,
    );
  } finally {
    await stopLookupOutage();
  }
  await page.getByRole("button", { name: "Retry deal lookup" }).click();
  await page.getByRole("link", { name: "Record deal" }).click();
  await fillTerms(page);
  await expect(page.getByText("Agent entitlement preview")).toBeVisible();
  await captureLayout(page, info, "deal-form");
  await page.getByRole("button", { name: "Record deal", exact: true }).click();
  await expect(page).toHaveURL(/\/crm\/commissions\/[a-f0-9-]+$/);
  const detail = new URL(page.url()).pathname;
  const id = detail.split("/").at(-1);
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Record agent payment" }),
  ).toHaveCount(0);

  await (await openEntry(page, "receipt", "10000")).click();
  await expect(
    page.getByText("Partially received", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Collect the remaining AED 10,000.00"),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "Edit terms" })).toHaveCount(0);
  await (await openEntry(page, "receipt", "10000")).click();
  await expect(page.getByText("Ready to pay", { exact: true })).toBeVisible();
  await captureLayout(page, info, "deal-detail");
  if (info.project.name === "desktop")
    await captureBrowserZoom(
      page,
      info.outputPath("deal-detail-native-200.png"),
    );

  const reopened = await page.request.patch(
    `/api/v1/staff/leads/${leadId}/stage`,
    {
      headers,
      data: { expectedVersion: leadVersion, stage: "offer" },
    },
  );
  expect(reopened.status(), await reopened.text()).toBe(200);
  await page.reload();
  await expect(page.getByText(/This lead is currently Offer/)).toBeVisible();
  await (await openEntry(page, "payment", "5000")).click();
  await expect(page.getByText("Partially paid", { exact: true })).toBeVisible();
  await expect(
    page
      .getByText("Correct active agent payments before voiding this receipt.")
      .first(),
  ).toBeVisible();

  await signIn(page, "agent");
  await page.goto(crm);
  await expect(
    page.getByRole("heading", { name: "My commissions" }),
  ).toBeVisible();
  await expect(
    page.getByText("Agency commission", { exact: true }),
  ).toHaveCount(0);
  await page.getByRole("link", { name: title, exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "My payment history" }),
  ).toBeVisible();
  await expect(page.getByText("Agent share", { exact: true })).toHaveCount(0);
  await expect(page.getByText(/This lead is currently/)).toHaveCount(0);
  await expect(
    page.getByRole("heading", { name: "Financial history" }),
  ).toHaveCount(0);
  const own = await (await page.request.get(`${api}/${id}`)).json();
  expect(own.payouts).toHaveLength(1);
  for (const key of [
    "commissionFils",
    "dealValueFils",
    "agentShareBps",
    "entries",
    "replacedByDealId",
    "currentLeadStage",
  ])
    expect(own).not.toHaveProperty(key);

  await signIn(page, "agent", "other-agent");
  expect((await page.request.get(`${api}/${id}`)).status()).toBe(404);
  await page.goto(detail);
  await expect(
    page.getByText("This commission record is unavailable to your account."),
  ).toBeVisible();

  await signIn(page, "manager");
  const reopenedVersion = (await reopened.json()).version as number;
  const won = await page.request.patch(`/api/v1/staff/leads/${leadId}/stage`, {
    headers,
    data: { expectedVersion: reopenedVersion, stage: "won" },
  });
  expect(won.status(), await won.text()).toBe(200);
  await page.goto(detail);
  const receipts = page
    .getByRole("listitem")
    .filter({ hasText: "Commission receipt" })
    .getByRole("button", { name: "Void entry" });
  await voidEntry(
    page,
    "Agent payment · AED 5,000.00",
    "Payment logged in error",
  );
  for (const reason of [
    "First receipt logged in error",
    "Second receipt logged in error",
  ]) {
    await receipts.first().click();
    const confirmation = page.getByRole("alertdialog");
    await confirmation.getByLabel("Reason").fill(reason);
    await confirmation
      .getByRole("button", { name: "Confirm void entry" })
      .click();
    await expect(page.getByText(reason, { exact: false })).toBeVisible();
  }
  await page.getByRole("button", { name: "Void deal", exact: true }).click();
  const confirmation = page.getByRole("alertdialog");
  await confirmation.getByLabel("Reason").fill("Incorrect agreed terms");
  await confirmation.getByRole("button", { name: "Confirm void deal" }).click();
  await page.getByRole("link", { name: "Create corrected deal" }).click();
  await fillTerms(page, "16000");
  await page
    .getByLabel("Correction reason")
    .fill("Corrected agency commission");
  await page.getByRole("button", { name: "Create corrected deal" }).click();
  await expect(
    page.getByRole("link", { name: "View earlier deal" }),
  ).toBeVisible();
  const correctedId = new URL(page.url()).pathname.split("/").at(-1);
  expect(correctedId).not.toBe(id);
  const corrected = await (
    await page.request.get(`${api}/${correctedId}`)
  ).json();
  expect(corrected).toMatchObject({
    commissionFils: 1600000,
    agentEntitlementFils: 800000,
    collectedFils: 0,
    paidFils: 0,
    entries: [],
    replacesDealId: id,
  });
  const lookup = await (
    await page.request.get(`${api}/by-lead/${leadId}`)
  ).json();
  expect(lookup.deal.id).toBe(correctedId);
  await page.goto(`${crm}?agentId=${encodeURIComponent(agent.id)}`);
  await expect(
    page.getByRole("link", { name: title, exact: true }),
  ).toBeVisible();
  await captureLayout(page, info, "commission-list");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});

test("a committed receipt with a lost response reconciles and replays once", async ({
  page,
}) => {
  const { dealId } = await seedDeal(page, await fixture(page));
  await page.goto(`${crm}/${dealId}`);
  const removeRule = await ruleFor(page, {
    method: "POST",
    path: `${api}/${dealId}/receipts`,
    loseResponse: true,
  });
  try {
    await (await openEntry(page, "receipt", "10000")).click();
    await expect(
      page.getByText(/Check the saved record before retrying/),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Retry same submission" }),
    ).toHaveCount(0);
  } finally {
    await removeRule();
  }
  await page.getByRole("button", { name: "Check saved record" }).click();
  await expect(page.getByText(/Saved collection AED 10,000.00/)).toBeVisible();
  const readOutage = await ruleFor(page, {
    method: "GET",
    path: `${api}/${dealId}`,
    status: 503,
  });
  try {
    await page.getByRole("button", { name: "Check saved record" }).click();
    await expect(
      page.getByText(/The current record could not be checked/),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Retry same submission" }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "Open saved deal", exact: true }),
    ).toHaveCount(0);
  } finally {
    await readOutage();
  }
  await page.getByRole("button", { name: "Check saved record" }).click();
  await expect(page.getByText(/Saved collection AED 10,000.00/)).toBeVisible();
  await page.getByRole("button", { name: "Retry same submission" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(
    page.getByText("Partially received", { exact: true }),
  ).toBeVisible();
  const detail = await (await page.request.get(`${api}/${dealId}`)).json();
  expect(detail.collectedFils).toBe(1000000);
  expect(detail.entries).toHaveLength(1);
});

test("stale terms rebase untouched values and reject a switched staff account", async ({
  page,
}) => {
  const data = await fixture(page);
  const { dealId, version } = await seedDeal(page, data);
  await page.goto(`${crm}/${dealId}/edit`);
  const share = page.getByLabel("Agent share (%)");
  const amount = page.getByLabel("Agency commission (AED)");
  await share.fill("45");
  await page.getByLabel("Actual deal value (AED)").fill("480000");
  const changed = await page.request.patch(`${api}/${dealId}`, {
    headers,
    data: {
      submissionId: randomUUID(),
      expectedVersion: version,
      propertyId: data.propertyId,
      agentId: data.agent.id,
      purpose: "sale",
      closedOn: "2025-01-02",
      dealValueFils: 55000000,
      commissionFils: 1800000,
      agentShareBps: 5000,
    },
  });
  expect(changed.status(), await changed.text()).toBe(200);
  const save = page.getByRole("button", { name: "Save terms" });
  await save.click();
  await page.getByRole("button", { name: "Check saved record" }).click();
  await expect(
    page.getByRole("status").filter({ hasText: /saved terms.*AED 18,000.00/i }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Refresh and review changes" })
    .click();
  await expect(amount).toHaveValue("18000.00");
  await expect(share).toHaveValue("45");
  await expect(page.getByLabel("Actual deal value (AED)")).toHaveValue(
    "480000",
  );
  const savedTerms = page.getByRole("region", { name: "Current saved terms" });
  await expect(
    savedTerms.getByText("AED 550,000.00", { exact: true }),
  ).toBeVisible();
  await expect(savedTerms.getByText("50.00%", { exact: true })).toBeVisible();
  await expect(savedTerms.getByText(/Your draft is retained/)).toBeVisible();

  await signIn(page, "admin");
  await save.click();
  await expect(page.getByText(/Your staff session changed/)).toBeVisible();
  const current = await (await page.request.get(`${api}/${dealId}`)).json();
  expect(current).toMatchObject({
    dealValueFils: 55000000,
    commissionFils: 1800000,
    agentShareBps: 5000,
  });
});

test("opening the saved deal after a lost receipt closes the dialog and reveals history", async ({
  page,
}) => {
  const { dealId } = await seedDeal(page, await fixture(page));
  await page.goto(`${crm}/${dealId}`);
  const removeRule = await ruleFor(page, {
    method: "POST",
    path: `${api}/${dealId}/receipts`,
    loseResponse: true,
  });
  try {
    await (await openEntry(page, "receipt", "10000")).click();
    await expect(
      page.getByText(/Check the saved record before retrying/),
    ).toBeVisible();
  } finally {
    await removeRule();
  }
  await page.getByRole("button", { name: "Check saved record" }).click();
  const openSaved = page.getByRole("button", {
    name: "Open saved deal",
    exact: true,
  });
  await expect(openSaved).toBeVisible();
  await openSaved.click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(
    page.getByRole("heading", { name: "Financial history" }),
  ).toBeVisible();
  await expect(
    page.getByText("Partially received", { exact: true }),
  ).toBeVisible();
  expect(
    (await (await page.request.get(`${api}/${dealId}`)).json()).entries,
  ).toHaveLength(1);
});

test("replacement recovers a stale lead version without a source deal change", async ({
  page,
}) => {
  const data = await fixture(page);
  const { dealId, version } = await seedDeal(page, data);
  const voided = await page.request.post(`${api}/${dealId}/void`, {
    headers,
    data: {
      submissionId: randomUUID(),
      expectedVersion: version,
      reason: "Wrong initial terms",
    },
  });
  expect(voided.status(), await voided.text()).toBe(200);
  await page.goto(`${crm}/${dealId}/replacement`);
  await fillTerms(page, "16000");
  await page.getByLabel("Correction reason").fill("Confirm revised commission");
  const leadChanged = await page.request.patch(
    `/api/v1/staff/leads/${data.leadId}/temperature`,
    {
      headers,
      data: { expectedVersion: data.leadVersion, temperature: "warm" },
    },
  );
  expect(leadChanged.status(), await leadChanged.text()).toBe(200);
  const submit = page.getByRole("button", { name: "Create corrected deal" });
  await submit.click();
  await page.getByRole("button", { name: "Check saved record" }).click();
  await page
    .getByRole("button", { name: "Refresh and review changes" })
    .click();
  await expect(page.getByLabel("Agency commission (AED)")).toHaveValue("16000");
  await submit.click();
  await expect(
    page.getByRole("link", { name: "View earlier deal" }),
  ).toBeVisible();
});

test("retry lookup yields to refreshed server data and an unavailable check allows closing safely", async ({
  page,
}) => {
  const data = await fixture(page);
  const lookupOutage = await ruleFor(page, {
    method: "GET",
    path: `${api}/by-lead/${data.leadId}`,
    status: 503,
  });
  try {
    await page.goto(`/crm/leads/${data.leadId}`);
    await expect(
      page.getByRole("button", { name: "Retry deal lookup" }),
    ).toBeVisible();
  } finally {
    await lookupOutage();
  }
  await page.getByRole("button", { name: "Retry deal lookup" }).click();
  await expect(page.getByRole("link", { name: "Record deal" })).toBeVisible();
  const { dealId } = await seedDeal(page, data);
  await page.getByLabel("Temperature", { exact: true }).selectOption("warm");
  await page.getByRole("button", { name: "Save temperature" }).click();
  await page.getByRole("link", { name: "View deal", exact: true }).click();

  const receiptOutage = await ruleFor(page, {
    method: "POST",
    path: `${api}/${dealId}/receipts`,
    loseResponse: true,
  });
  let removeDetailOutage;
  try {
    await (await openEntry(page, "receipt", "10000")).click();
    await expect(
      page.getByText(/Check the saved record before retrying/),
    ).toBeVisible();
    removeDetailOutage = await ruleFor(page, {
      method: "GET",
      path: `${api}/${dealId}`,
      status: 503,
    });
    await page.getByRole("button", { name: "Check saved record" }).click();
    await expect(
      page.getByText(/The current record could not be checked/),
    ).toBeVisible();
    await page.getByRole("button", { name: "Close and review later" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "Record receipt" }),
    ).toBeDisabled();
  } finally {
    await receiptOutage();
    await removeDetailOutage?.();
  }
  await page.getByRole("button", { name: "Refresh saved deal" }).click();
  await expect(
    page.getByText("Partially received", { exact: true }),
  ).toBeVisible();
});
