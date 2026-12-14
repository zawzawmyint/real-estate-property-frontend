import { getLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
export default async function PortalPage() {
  redirect({ href: "/portal/saved-properties", locale: await getLocale() });
}
