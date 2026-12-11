import { useMemo } from "react";
import { createTranslator, useLocale, useTranslations } from "next-intl";
import english from "../../messages/en/crm.json";
import arabic from "../../messages/ar/crm.json";

type Values = Record<string, string | number | Date>;
type MessageKey = keyof typeof english;
export type CrmCopy = ((source: string, values?: Values) => string) & {
  locale: "en" | "ar";
};
const translatedLabels = new Set(Object.values(arabic));
const keys = new Map<string, MessageKey>(
  Object.entries(english).map(([key, source]) => [source, key as MessageKey]),
);

/** Adapt existing reviewed UI-label maps to stable next-intl message keys. */
export function bindCrmCopy(
  translate: (key: MessageKey, values?: Values) => string,
  locale: "en" | "ar" = "en",
): CrmCopy {
  return Object.assign(
    (source: string, values?: Values) => {
      if (!source) return "";
      const key = keys.get(source);
      if (key) return translate(key, values);
      // Existing reviewed label maps can already contain localized static copy.
      if (locale === "ar" && translatedLabels.has(source)) return source;
      if (process.env.NODE_ENV !== "production")
        throw new Error("Unregistered CRM interface message");
      return translate("textUnavailable");
    },
    { locale },
  );
}

export function useCrmCopy(): CrmCopy {
  const locale = useLocale() === "ar" ? "ar" : "en";
  const translate = useTranslations("crm");
  return useMemo(() => bindCrmCopy(translate, locale), [translate, locale]);
}

/** Explicit locale for pure presentation/validation helpers; never request-global state. */
export function createCrmCopy(locale: "en" | "ar"): CrmCopy {
  return bindCrmCopy(
    createTranslator({ locale, messages: locale === "ar" ? arabic : english }),
    locale,
  );
}

export function crmValidationMessage(
  copy: CrmCopy,
  message?: string,
): string | undefined {
  if (!message) return undefined;
  return keys.has(message)
    ? copy(message)
    : copy("The request could not be completed. Please try again.");
}
