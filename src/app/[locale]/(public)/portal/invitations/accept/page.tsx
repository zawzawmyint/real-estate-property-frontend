import { getTranslations } from "next-intl/server";
import { AccountFrame } from "@/features/client-portal/account-frame";
import { SecurityLink } from "@/features/client-portal/security-link";
import { getClientSession } from "@/features/client-portal/server";
export async function generateMetadata() {
  const t = await getTranslations("portal.invitation");
  return { title: t("title") };
}
export default async function Page() {
  const t = await getTranslations("portal.invitation");
  const client = await getClientSession();
  return (
    <AccountFrame title={t("title")}>
      <SecurityLink mode="invitation" clientEmail={client?.email} />
    </AccountFrame>
  );
}
