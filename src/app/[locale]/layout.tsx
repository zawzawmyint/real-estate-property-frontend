import type { Metadata } from "next";
import localFont from "next/font/local";
import "../globals.css";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { LocaleNavigationProvider } from "@/i18n/locale-navigation-guard";
const arabic = localFont({
  src: "../fonts/NotoSansArabic-Variable.ttf",
  weight: "100 900",
  variable: "--font-arabic",
  preload: false,
  display: "swap",
});

const poppins = localFont({
  src: [
    { path: "../fonts/Poppins-Regular.ttf", weight: "400", style: "normal" },
    { path: "../fonts/Poppins-Medium.ttf", weight: "500", style: "normal" },
    { path: "../fonts/Poppins-SemiBold.ttf", weight: "600", style: "normal" },
  ],
  variable: "--font-poppins",
  display: "swap",
});

const lora = localFont({
  src: "../fonts/Lora-Variable.ttf",
  weight: "400 700",
  style: "normal",
  variable: "--font-lora",
  display: "swap",
  adjustFontFallback: "Times New Roman",
});

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const t = await getTranslations({ locale, namespace: "common" });
  return {
    title: { default: t("brand"), template: "%s | " + t("brand") },
    description: t("description"),
  };
}

export default async function RootLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("common");
  return (
    <html
      lang={locale}
      dir={locale === "ar" ? "rtl" : "ltr"}
      className={`${poppins.variable} ${lora.variable} ${arabic.variable}`}
    >
      <body className="antialiased">
        <a
          href="#main-content"
          className="sr-only fixed start-4 top-4 z-50 rounded-lg bg-primary px-5 py-3 text-primary-foreground focus:not-sr-only"
        >
          {t("skip")}
        </a>
        <NextIntlClientProvider>
          <LocaleNavigationProvider>{children}</LocaleNavigationProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
