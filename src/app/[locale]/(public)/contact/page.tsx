import { getLocale, getTranslations } from "next-intl/server";
import type { Metadata } from "next";
import { Suspense } from "react";
import { ContactContent } from "@/features/agency/public/contact-content";
import { ContactLoading } from "@/features/agency/public/agency-states";
import { getPublicAgency } from "@/features/agency/data/queries";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("public.contactPage");
  const agency = await getPublicAgency(await getLocale()).catch(() => null);
  return {
    title: t("title"),
    description: t("description"),
    robots:
      agency && !agency.isDemo ? undefined : { index: false, follow: true },
  };
}

export default function ContactPage() {
  return (
    <main id="main-content">
      <Suspense fallback={<ContactLoading />}>
        <ContactContent />
      </Suspense>
    </main>
  );
}
