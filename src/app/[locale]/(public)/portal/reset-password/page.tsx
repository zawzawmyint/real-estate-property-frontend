import { getTranslations } from "next-intl/server";
import { AccountFrame } from "@/features/client-portal/account-frame";
import { SecurityLink } from "@/features/client-portal/security-link";
export async function generateMetadata() {
  return { title: (await getTranslations("portal.reset"))("title") };
}
export default async function Page() {
  const t = await getTranslations("portal.reset");
  return (
    <AccountFrame title={t("title")}>
      <SecurityLink mode="reset-password" />
    </AccountFrame>
  );
}
