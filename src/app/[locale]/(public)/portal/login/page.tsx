import { getTranslations } from "next-intl/server";
import { AccountFrame } from "@/features/client-portal/account-frame";
import { AuthForm } from "@/features/client-portal/auth-form";
import { safePortalReturn } from "@/features/client-portal/input";
export async function generateMetadata() {
  const t = await getTranslations("portal.login");
  return { title: t("title") };
}
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ returnTo?: string | string[] }>;
}) {
  const returnTo = safePortalReturn((await searchParams).returnTo);
  const t = await getTranslations("portal.login");
  return (
    <AccountFrame title={t("title")} description={t("description")}>
      <AuthForm mode="login" returnTo={returnTo} />
    </AccountFrame>
  );
}
