import { chromium, expect, type Page } from "@playwright/test";
import { writeFile } from "node:fs/promises";

export async function capturePortalZoom(page: Page, file: string) {
  const executablePath = process.env.PUBLIC_BROWSER_EXECUTABLE;
  const context = await chromium.launchPersistentContext("", {
    ...(executablePath ? { executablePath } : { channel: "chromium" }),
    headless: true,
    viewport: null,
    deviceScaleFactor: undefined,
    isMobile: undefined,
    args: ["--window-size=1280,1000"],
  });
  try {
    await context.addCookies(await page.context().cookies());
    const account = await context.newPage();
    await account.goto(page.url());
    const baseline = await account.evaluate(() => ({
      ratio: devicePixelRatio,
      width: innerWidth,
    }));
    const settings = await context.newPage();
    await settings.goto("chrome://settings/appearance");
    await settings.locator("#zoomLevel").selectOption("2");
    await settings.close();
    await account.reload();
    await expect
      .poll(() => account.evaluate(() => devicePixelRatio))
      .toBe(baseline.ratio * 2);
    expect(await account.evaluate(() => innerWidth)).toBeLessThanOrEqual(
      Math.ceil(baseline.width / 2),
    );
    await expect(
      account.getByRole("heading", { level: 2 }).first(),
    ).toBeVisible();
    expect(
      await account.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    const cdp = await context.newCDPSession(account);
    const capture = await cdp.send("Page.captureScreenshot", { format: "png" });
    await writeFile(file, Buffer.from(capture.data, "base64"));
  } finally {
    await context.close();
  }
}
