import { getTranslations } from "next-intl/server";
import { buttonVariants } from "@/components/ui/button-variants";
import type { Metadata } from "next";
import { Link } from "@/i18n/navigation";
import { NavigationPending } from "@/components/ui/navigation-pending";
import { notFound } from "next/navigation";
import { redirect } from "@/i18n/navigation";
import { getLocale } from "next-intl/server";
import { propertyContent } from "@/features/properties/shared/property-content";
import { Badge } from "@/components/ui/badge";
import { requireStaffSession } from "@/lib/auth/server";
import { getStaffProperty } from "@/lib/api/server";
import { PropertyApiError } from "@/features/properties/data/request";
import { PropertyReadOnly } from "@/features/properties/crm/property-read-only";
import { propertyIdSchema } from "@/features/properties/data/action-input";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("public.staffProperty");
  return { title: t("metaTitle"), robots: { index: false, follow: false } };
}

export default async function PropertyDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const staff = await requireStaffSession();
  const t = await getTranslations("public.staffProperty");
  const { id } = await params;

  if (!propertyIdSchema.safeParse(id).success) notFound();

  const canEdit = staff.role !== "agent";
  let property;

  try {
    property = await getStaffProperty(id);
  } catch (error) {
    if (error instanceof PropertyApiError && error.status === 404) notFound();
    if (error instanceof PropertyApiError && error.status === 401)
      return redirect({ href: "/login", locale: await getLocale() });

    throw error;
  }

  const title = propertyContent(
    property.title,
    property.titleAr,
    await getLocale(),
  );

  return (
    <main id="main-content" className="min-w-0 flex-1 px-4 py-10 sm:px-8">
      <h1 className="text-3xl font-semibold tracking-tight">{t("title")}</h1>
      <p className="mt-3 break-words text-sm text-muted-foreground">
        <bdi lang={title.lang} dir={title.dir}>
          {title.text}
        </bdi>{" "}
        {property.isDemo && <Badge variant="outline">{t("demo")}</Badge>}
      </p>
      <div className="mb-6 flex flex-wrap gap-6">
        {canEdit && (
          <Link
            href={`/crm/properties/${id}/edit`}
            className={buttonVariants({ variant: "outline" })}
          >
            {t("edit")}
          </Link>
        )}
        {property.publishingState === "published" &&
          property.availability === "available" && (
            <Link
              href={`/properties/${id}`}
              className={buttonVariants({ variant: "outline" })}
            >
              {t("view")}
              <NavigationPending />
            </Link>
          )}
      </div>
      <PropertyReadOnly property={property} canEdit={canEdit} />
    </main>
  );
}
