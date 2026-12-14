import { expect, type APIRequestContext } from "@playwright/test";
const reader = "http://127.0.0.1:4314/messages";
const origin = "http://localhost:3100";
export async function capturedPortalLink(
  request: APIRequestContext,
  email: string,
  path: string,
) {
  let link = "";
  await expect
    .poll(
      async () => {
        const response = await request.get(
          reader + "?to=" + encodeURIComponent(email),
        );
        expect(response.ok()).toBe(true);
        const messages = (await response.json()) as { text: string }[];
        for (const mail of messages.toReversed()) {
          const urls = mail.text.match(/https?:\/\/[^\s<>]+/g) ?? [];
          const found = urls.find(
            (value) =>
              new URL(value).origin === origin &&
              new URL(value).pathname === path,
          );
          if (found) {
            link = found;
            return true;
          }
        }
        return false;
      },
      { timeout: 20000 },
    )
    .toBe(true);
  return link;
}
