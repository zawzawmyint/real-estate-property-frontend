import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

export function ContactIntroduction({ children }: { children?: ReactNode }) {
  const t = useTranslations("public.contactIntro");
  return (
    <section className="agency-contact-intro" aria-labelledby="contact-heading">
      <p className="text-xs font-semibold tracking-[0.18em] uppercase">
        {t("eyebrow")}
      </p>
      <h1 id="contact-heading" className="display-heading">
        {t("title")}
      </h1>
      <p className="mt-6 text-lg leading-8">{t("tagline")}</p>
      <p className="mt-6 text-sm leading-7 text-white/85">{t("description")}</p>
      {children}
    </section>
  );
}
