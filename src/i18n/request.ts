import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import { routing } from "./routing";
export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = hasLocale(routing.locales, requested)
    ? requested
    : routing.defaultLocale;
  const [common, publicMessages, portal, crm] = await Promise.all([
    import(`../../messages/${locale}/common.json`),
    import(`../../messages/${locale}/public.json`),
    import(`../../messages/${locale}/portal.json`),
    import(`../../messages/${locale}/crm.json`),
  ]);
  return {
    locale,
    timeZone: "Asia/Dubai",
    messages: {
      common: common.default,
      public: publicMessages.default,
      portal: portal.default,
      crm: crm.default,
    },
  };
});
