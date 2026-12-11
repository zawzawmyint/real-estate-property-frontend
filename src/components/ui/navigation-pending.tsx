"use client";

import { useTranslations } from "next-intl";
import { useLinkStatus } from "next/link";
import { createPortal } from "react-dom";
import { Spinner } from "./spinner";

export function NavigationPending() {
  const t = useTranslations("common");
  const { pending } = useLinkStatus();

  if (!pending || typeof document === "undefined") return null;

  return createPortal(
    <span
      role="status"
      className="pointer-events-none fixed inset-x-4 bottom-5 z-50 mx-auto inline-flex w-fit max-w-[calc(100%-2rem)] items-center gap-3 rounded-xl border border-border bg-card px-5 py-3 text-sm text-primary shadow-lg"
    >
      <Spinner />
      <span className="text-muted-foreground">{t("opening")}</span>
    </span>,
    document.body,
  );
}
