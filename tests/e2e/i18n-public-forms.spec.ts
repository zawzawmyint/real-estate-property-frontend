import { expect, test, type Page } from "@playwright/test";

async function localePreference(page: Page) {
  return (await page.context().cookies()).find(
    (cookie) => cookie.name === "NEXT_LOCALE",
  )?.value;
}

test("an untouched contact form and cleared draft switch without a discard prompt", async ({
  page,
}) => {
  const confirmations: string[] = [];
  page.on("dialog", async (dialog) => {
    confirmations.push(dialog.message());
    await dialog.dismiss();
  });
  await page.goto("/contact");
  await expect(page.getByLabel("Full name", { exact: true })).toBeEnabled();
  await page
    .getByRole("button", { name: "Switch to Arabic", exact: true })
    .click();
  await expect(page).toHaveURL(/\/ar\/contact$/);
  expect(confirmations).toEqual([]);
  const name = page.getByLabel("الاسم الكامل", { exact: true });
  await name.fill("Temporary enquiry draft");
  await name.fill("");
  await page
    .getByRole("button", { name: "التبديل إلى الإنجليزية", exact: true })
    .click();
  await expect.poll(() => new URL(page.url()).pathname).toBe("/contact");
  expect(confirmations).toEqual([]);
  await page.goto("/agents");
  await expect(page.getByLabel("Full name", { exact: true })).toBeEnabled();
  await page
    .getByRole("button", { name: "Switch to Arabic", exact: true })
    .click();
  await expect.poll(() => new URL(page.url()).pathname).toBe("/ar/agents");
  expect(confirmations).toEqual([]);
});

test("cancelling a language switch keeps the property enquiry draft", async ({
  page,
}) => {
  const response = await page.request.get("/api/v1/properties?pageSize=1");
  expect(response.ok()).toBe(true);
  const { items } = (await response.json()) as { items: { id: string }[] };
  expect(items[0]).toBeDefined();
  const path = "/properties/" + items[0]!.id;
  await page.goto(path);

  const name = page.getByLabel("Name", { exact: true });
  const switcher = page.getByRole("button", { name: "Switch to Arabic" });
  await expect(switcher).toBeEnabled();
  await expect.poll(() => localePreference(page)).toBe("en");
  await name.fill("An enquiry draft");

  const discard = page
    .waitForEvent("dialog")
    .then((dialog) => dialog.dismiss());
  await switcher.click();
  await discard;

  await expect(page).toHaveURL(new RegExp(path + "$"));
  await expect(name).toHaveValue("An enquiry draft");
  expect(await localePreference(page)).toBe("en");

  const accept = page.waitForEvent("dialog").then((dialog) => dialog.accept());
  await switcher.click();
  await accept;

  await expect(page).toHaveURL(new RegExp("/ar" + path + "$"));
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByLabel("الاسم", { exact: true })).toHaveValue("");
});

test("cancelling a language switch keeps the portal sign-in form", async ({
  page,
}) => {
  test.skip(
    process.env.STAFF_E2E_CLIENT_PORTAL !== "1",
    "Requires the disposable portal fixture.",
  );
  await page.goto("/portal/login");
  const switcher = page.getByRole("button", { name: "Switch to Arabic" });
  await expect(switcher).toBeEnabled();
  await expect.poll(() => localePreference(page)).toBe("en");

  const email = page.getByLabel("Email address");
  await email.fill("draft@example.com");
  const discard = page
    .waitForEvent("dialog")
    .then((dialog) => dialog.dismiss());
  await switcher.click();
  await discard;

  await expect(page).toHaveURL(/\/portal\/login$/);
  await expect(email).toHaveValue("draft@example.com");
  expect(await localePreference(page)).toBe("en");
});

test("uncertain verification keeps language switching blocked until recovery", async ({
  page,
}) => {
  test.skip(
    process.env.STAFF_E2E_CLIENT_PORTAL !== "1",
    "Requires the disposable portal fixture.",
  );
  await page.route("**/api/v1/client-auth/verify-email?**", (route) =>
    route.fulfill({
      status: 503,
      contentType: "application/json",
      body: JSON.stringify({
        code: "SERVICE_UNAVAILABLE",
        message: "Unavailable",
      }),
    }),
  );
  await page.goto("/portal/verify-email#token=" + "x".repeat(40));
  await page.getByRole("button", { name: "Verify email", exact: true }).click();
  await expect(
    page.getByText(
      "We couldn’t confirm verification. Try signing in or request a new email.",
    ),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Switch to Arabic", exact: true })
    .click();
  await expect(page).toHaveURL(/\/portal\/verify-email$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(
    page.getByRole("link", { name: "Sign in", exact: true }),
  ).toBeVisible();
});

test("an uncertain staff sign-in blocks switching until an explicit retry or recovery", async ({
  page,
}) => {
  await page.route("**/api/v1/auth/sign-in/email", (route) =>
    route.fulfill({
      status: 503,
      contentType: "application/json",
      body: JSON.stringify({
        code: "SERVICE_UNAVAILABLE",
        message: "Unavailable",
      }),
    }),
  );
  await page.goto("/login");
  await page
    .getByLabel("Email address", { exact: true })
    .fill("test-only@example.com");
  await page
    .getByLabel("Password", { exact: true })
    .fill("Test-only browser password 17!");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(
    page.getByText("Sign-in is unavailable. Please try again.", {
      exact: true,
    }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Switch to Arabic", exact: true })
    .click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByLabel("Email address", { exact: true })).toHaveValue(
    "test-only@example.com",
  );
});
