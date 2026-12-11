"use client";

import { useTranslations } from "next-intl";
import { useTransition } from "react";
import { useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

export function PropertyRetry() {
  const t = useTranslations("public.retry");
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <Button
      variant="outline"
      disabled={pending}
      aria-busy={pending}
      onClick={() => startTransition(() => router.refresh())}
      className="gap-2"
    >
      {pending && <Spinner className="size-5 text-primary" />}
      {pending ? t("pending") : t("retry")}
    </Button>
  );
}
