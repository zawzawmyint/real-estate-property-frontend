import { getTranslations } from "next-intl/server";
import type { Metadata } from "next";
import { Link } from "@/i18n/navigation";
import { requireStaffSession } from "@/lib/auth/server";
import { PropertyForm } from "@/features/properties/crm/property-form";
import { Alert, AlertDescription } from "@/components/ui/alert";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("public.newProperty");
  return { title: t("metaTitle"), robots: { index: false, follow: false } };
}

export default async function NewPropertyPage() {
  const staff = await requireStaffSession();
  const t = await getTranslations("public.newProperty");

  return (
    <main id="main-content" className="min-w-0 flex-1 px-4 py-10 sm:px-8">
      <h1 className="mb-3 text-3xl font-semibold tracking-tight">
        {t("title")}
      </h1>
      <p className="mb-8 text-sm text-muted-foreground">{t("description")}</p>
      {staff.role === "agent" ? (
        <Alert variant="destructive">
          <AlertDescription>
            {t("readOnly")}{" "}
            <Link href="/crm/properties" className="underline">
              {t("back")}
            </Link>
          </AlertDescription>
        </Alert>
      ) : (
        <PropertyForm role={staff.role} />
      )}
    </main>
  );
}
