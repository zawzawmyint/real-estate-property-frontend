export function propertyContent(
  english: string,
  arabic: string | null | undefined,
  locale: string,
) {
  if (locale === "ar" && arabic)
    return { text: arabic, lang: "ar", dir: "rtl" } as const;

  return { text: english, lang: "en", dir: "ltr" } as const;
}
