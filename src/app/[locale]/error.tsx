"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";

export default function ErrorPage({
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  const t = useTranslations("common");
  return (
    <main id="main-content" className="mx-auto w-full max-w-xl px-6 py-20">
      <h1 className="text-3xl font-semibold tracking-tight">
        {t("errorHeading")}
      </h1>
      <p className="mt-4 mb-7 leading-7 text-muted-foreground">
        {t("errorBody")}
      </p>
      <Button onClick={retry}>{t("retry")}</Button>
    </main>
  );
}
