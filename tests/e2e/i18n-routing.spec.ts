import { expect, test } from "@playwright/test";

test("a committed deep link updates the language used by Home", async ({
  page,
  context,
  baseURL,
}) => {
  await context.addCookies([
    { name: "NEXT_LOCALE", value: "ar", url: baseURL! },
  ]);
  await page.goto("/properties?purpose=sale");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect
    .poll(
      async () =>
        (await context.cookies()).find((c) => c.name === "NEXT_LOCALE")?.value,
    )
    .toBe("en");
  await page
    .getByRole("button", { name: "Switch to Arabic", exact: true })
    .first()
    .click();
  await expect(page).toHaveURL(/\/ar\/properties\?purpose=sale$/);
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await page.goto("/");
  await expect(page).toHaveURL(/\/ar$/);
  const prefetch = await context.request.get("/en/contact", {
    headers: { "next-router-prefetch": "1" },
    maxRedirects: 0,
  });
  expect(prefetch.headers()["set-cookie"] ?? "").not.toContain("NEXT_LOCALE");
  await page.goto("/en/contact");
  await expect(page).toHaveURL(/\/contact$/);
  await expect
    .poll(
      async () =>
        (await context.cookies()).find((c) => c.name === "NEXT_LOCALE")?.value,
    )
    .toBe("en");
});

for (const path of [
  "/portal/verify-email",
  "/portal/reset-password",
  "/portal/invitations/accept",
]) {
  test(
    "remembered Arabic preserves the confirmation fragment at " + path,
    async ({ page, context, baseURL }) => {
      test.skip(
        process.env.STAFF_E2E_CLIENT_PORTAL !== "1",
        "Requires the enabled disposable client portal.",
      );
      await context.addCookies([
        { name: "NEXT_LOCALE", value: "ar", url: baseURL! },
      ]);
      await page.addInitScript(() => {
        if (location.hash === "#token=" + "x".repeat(40))
          document.addEventListener("DOMContentLoaded", () => {
            (
              window as Window & { testFragmentArrived?: boolean }
            ).testFragmentArrived = true;
          });
      });
      const first = page.waitForResponse(
        (response) =>
          new URL(response.url()).pathname === path &&
          response.request().isNavigationRequest(),
      );
      await page.goto(path + "#token=" + "x".repeat(40));
      const redirected = await first;
      expect(redirected.status()).toBe(307);
      expect(
        new URL((await redirected.headerValue("location"))!, baseURL).href,
      ).toBe(baseURL + "/ar" + path);
      expect((await redirected.headerValue("set-cookie")) ?? "").not.toContain(
        "NEXT_LOCALE",
      );
      await expect
        .poll(() =>
          page.evaluate(
            () =>
              (window as Window & { testFragmentArrived?: boolean })
                .testFragmentArrived,
          ),
        )
        .toBe(true);
      await expect(page).toHaveURL(baseURL + "/ar" + path);
      expect(
        (await context.cookies()).find((c) => c.name === "NEXT_LOCALE")?.value,
      ).toBe("ar");
    },
  );
}
