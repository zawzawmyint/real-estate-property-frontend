import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { Metadata } from "next";
import { requireStaffSession } from "@/lib/auth/server";
import { PageHeader } from "@/components/layout/page-header";
import { PropertyImport } from "@/features/properties/crm/property-import";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { buttonVariants } from "@/components/ui/button-variants";
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("public.importPage");
  return { title: t("metaTitle"), robots: { index: false, follow: false } };
}
export default async function PropertyImportPage() {
  const staff = await requireStaffSession();
  const t = await getTranslations("public.importPage");
  return (
    <main id="main-content" className="min-w-0 flex-1 px-4 py-6 sm:px-8">
      <PageHeader title={t("title")} description={t("description")} />
      {staff.role === "agent" ? (
        <Alert variant="destructive">
          <AlertDescription>
            {t("denied")}{" "}
            <Link href="/crm/properties" className="underline">
              {t("back")}
            </Link>
          </AlertDescription>
        </Alert>
      ) : (
        <div className="space-y-6">
          <div className="space-y-3">
            <a
              href="/api/v1/staff/properties/imports/template"
              download
              className={buttonVariants({ variant: "outline" })}
            >
              {t("template")}
            </a>
            <p className="text-sm text-muted-foreground">{t("format")}</p>
          </div>
          <PropertyImport staffId={staff.id} />
        </div>
      )}
    </main>
  );
}
