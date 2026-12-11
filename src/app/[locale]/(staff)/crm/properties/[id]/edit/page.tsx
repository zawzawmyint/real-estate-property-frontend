import { getTranslations } from "next-intl/server";
import type { Metadata } from "next";
import { Link } from "@/i18n/navigation";
import { notFound } from "next/navigation";
import { redirect } from "@/i18n/navigation";
import { getLocale } from "next-intl/server";
import { propertyContent } from "@/features/properties/shared/property-content";
import { requireStaffSession } from "@/lib/auth/server";
import { getStaffProperty } from "@/lib/api/server";
import { PropertyForm } from "@/features/properties/crm/property-form";
import { PropertyApiError } from "@/features/properties/data/request";
import { Badge } from "@/components/ui/badge";
import { propertyIdSchema } from "@/features/properties/data/action-input";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("public.editProperty");
  return { title: t("metaTitle"), robots: { index: false, follow: false } };
}

export default async function EditPropertyPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const staff = await requireStaffSession();
  const t = await getTranslations("public.editProperty");
  const { id } = await params;

  if (!propertyIdSchema.safeParse(id).success) notFound();

  if (staff.role === "agent")
    return redirect({
      href: `/crm/properties/${id}`,
      locale: await getLocale(),
    });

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
      <p className="mb-8 mt-3 break-words text-sm text-muted-foreground">
        <bdi lang={title.lang} dir={title.dir}>
          {title.text}
        </bdi>{" "}
        {property.isDemo && <Badge variant="outline">{t("demo")}</Badge>}
      </p>
      <Link
        href={`/crm/properties/${id}`}
        className="mb-6 inline-flex min-h-11 items-center text-primary underline"
      >
        {t("back")}
      </Link>
      <PropertyForm initialProperty={property} role={staff.role} />
    </main>
  );
}
