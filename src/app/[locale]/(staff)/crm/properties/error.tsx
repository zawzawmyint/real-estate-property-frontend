"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";

export default function PropertiesError({ retry }: { retry: () => void }) {
  const t = useTranslations("public.inventoryError");
  return (
    <main
      id="main-content"
      className="min-w-0 flex-1 space-y-6 px-4 py-10 sm:px-8"
    >
      <h1 className="text-3xl font-semibold">{t("title")}</h1>
      <Alert variant="destructive">
        <AlertDescription>{t("description")}</AlertDescription>
      </Alert>
      <Button onClick={retry}>{t("retry")}</Button>
      <Link href="/crm/properties" className="ms-4 text-primary underline">
        {t("back")}
      </Link>
    </main>
  );
}
