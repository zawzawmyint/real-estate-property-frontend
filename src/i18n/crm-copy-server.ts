import "server-only";
import { getLocale, getTranslations } from "next-intl/server";
import { bindCrmCopy } from "./crm-copy";

export async function getCrmCopy() {
  const [translate, locale] = await Promise.all([
    getTranslations("crm"),
    getLocale(),
  ]);
  return bindCrmCopy(translate, locale === "ar" ? "ar" : "en");
}
