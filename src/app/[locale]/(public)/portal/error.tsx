"use client";
import { useTranslations } from "next-intl";
import { AccountFrame } from "@/features/client-portal/account-frame";
import { Button } from "@/components/ui/button";
export default function PortalError({ retry }: { retry: () => void }) {
  const t = useTranslations("portal.unavailable");
  return (
    <AccountFrame title={t("title")} description={t("description")}>
      <Button onClick={retry}>{t("retry")}</Button>
    </AccountFrame>
  );
}
