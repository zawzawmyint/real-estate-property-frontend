import type { EditorialLanguage } from "../data/types";

export function editorialLanguage(lang: EditorialLanguage | undefined) {
  if (lang === "ar") return { lang, dir: "rtl" } as const;
  if (lang === "en") return { lang, dir: "ltr" } as const;
  return {};
}

export function spokenLanguageLabel(
  language: string,
  translate: (key: "english" | "arabic" | "french") => string,
) {
  switch (language) {
    case "English":
      return translate("english");
    case "Arabic":
      return translate("arabic");
    case "French":
      return translate("french");
    default:
      return language;
  }
}
