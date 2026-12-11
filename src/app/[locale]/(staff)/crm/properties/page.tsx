import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/layout/page-header";
import type { Metadata } from "next";
import { Link } from "@/i18n/navigation";
import { Suspense } from "react";
import { requireStaffSession } from "@/lib/auth/server";
import { PropertyInventoryFilters } from "@/features/properties/crm/property-inventory-filters";
import { PropertyInventoryResults } from "@/features/properties/crm/property-inventory-results";
import { PropertyInventoryLoading } from "@/features/properties/shared/property-loading";
import {
  parsePropertyFilters,
  searchParamsToURL,
  serializePropertyFilters,
  propertyExportQuery,
  type PropertyFilters,
} from "@/features/properties/data/filters";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { buttonVariants } from "@/components/ui/button-variants";
import { Icon } from "@/components/ui/icon";
import { Skeleton } from "@/components/ui/skeleton";
import { SessionServiceError } from "@/lib/auth/transport";
import { CsvExportButton } from "@/components/crm/csv-export-button";
import { cn } from "@/lib/utils";

async function CreatePropertyAction({
  filters,
  scope,
}: {
  filters: PropertyFilters;
  scope: string;
}) {
  const t = await getTranslations("public.inventoryPage");
  let staff;
  try {
    staff = await requireStaffSession();
  } catch (error) {
    if (!(error instanceof SessionServiceError)) throw error;
    return null;
  }
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-3">
      <CsvExportButton
        entity="properties"
        query={propertyExportQuery(filters)}
        scope={scope}
      />
      {staff.role !== "agent" && (
        <>
          <Link
            href="/crm/properties/import"
            className={cn(buttonVariants({ variant: "outline" }), "px-3")}
          >
            {t("import")}
          </Link>
          <Link
            href="/crm/properties/new"
            className={cn(buttonVariants(), "gap-2 px-3 sm:px-5")}
            aria-label={t("add")}
            title={t("add")}
          >
            <Icon name="plus" />
            {t("add")}
          </Link>
        </>
      )}
    </div>
  );
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("public.inventoryPage");
  return { title: t("metaTitle"), robots: { index: false, follow: false } };
}

export default async function PropertiesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  let filters;
  const t = await getTranslations("public.inventoryPage");
  const appliedQuery = searchParamsToURL(await searchParams);

  try {
    filters = parsePropertyFilters(appliedQuery, true);
  } catch {
    return (
      <main id="main-content" className="min-w-0 flex-1 px-4 py-10 sm:px-8">
        <h1 className="mb-6 text-3xl font-semibold">{t("title")}</h1>
        <Alert variant="destructive">
          <AlertDescription>
            {t("invalid")}{" "}
            <Link
              href="/crm/properties"
              className={buttonVariants({ variant: "outline" })}
            >
              {t("clear")}
            </Link>
          </AlertDescription>
        </Alert>
      </main>
    );
  }

  return (
    <main id="main-content" className="min-w-0 flex-1 px-4 py-6 sm:px-8">
      <PageHeader
        variant="workspace"
        title={t("title")}
        description={t("description")}
        actions={
          <Suspense
            fallback={
              <Skeleton className="h-11 w-36" aria-label={t("permissions")} />
            }
          >
            <CreatePropertyAction
              filters={filters}
              scope={appliedQuery.toString()}
            />
          </Suspense>
        }
      />
      <div className="space-y-4">
        <PropertyInventoryFilters filters={filters} />
        <Suspense
          key={serializePropertyFilters(filters).toString()}
          fallback={<PropertyInventoryLoading />}
        >
          <PropertyInventoryResults filters={filters} />
        </Suspense>
      </div>
    </main>
  );
}
