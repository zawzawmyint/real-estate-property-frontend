"use client";
import { useLocale, useTranslations } from "next-intl";
import { useLocaleChange } from "./locale-navigation-guard";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";
export function LocaleSwitcher({
  inverse = false,
  presentation = "compact",
}: {
  inverse?: boolean;
  presentation?: "compact" | "menu";
}) {
  const context = useLocaleChange();
  const target = useLocale() === "ar" ? "en" : "ar";
  const t = useTranslations("common");
  return (
    <Button
      type="button"
      disabled={!context?.ready}
      aria-label={t("switchLanguage")}
      variant="ghost"
      size="sm"
      className={cn(
        "shrink-0 gap-2 border border-border",
        inverse &&
          "border-primary-foreground/25 text-primary-foreground hover:bg-primary-foreground/10",
        presentation === "menu" && "w-full justify-between border-0",
      )}
      onClick={() => void context?.requestLocaleChange(target)}
    >
      <span className="inline-flex items-center gap-2">
        <Icon name="globe" />
        {presentation === "menu" && <span>{t("language")}</span>}
      </span>
      <span
        lang={target}
        dir={target === "ar" ? "rtl" : "ltr"}
        className={
          presentation === "menu"
            ? "rounded-md bg-muted px-2 py-1 text-xs font-medium text-muted-foreground"
            : undefined
        }
      >
        {target === "ar" ? "العربية" : "English"}
      </span>
    </Button>
  );
}
