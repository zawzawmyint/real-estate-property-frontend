import { getTranslations } from "next-intl/server";
import { buttonVariants } from "@/components/ui/button-variants";
import type { Metadata } from "next";
import { Link } from "@/i18n/navigation";
import { PublicSectionHeader } from "@/components/layout/public-section-header";
import { Suspense } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { PropertyFilters } from "@/features/properties/public/property-filters";
import { PropertyCardsLoading } from "@/features/properties/shared/property-loading";
import { PropertyResults } from "@/features/properties/public/property-results";
import {
  parsePublicFilters,
  PropertyFilterError,
  searchParamsToURL,
  serializePropertyFilters,
} from "@/features/properties/data/filters";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("public.listings");
  return { title: t("metaTitle"), description: t("metaDescription") };
}

export default async function PropertiesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  let query = "";
  const t = await getTranslations("public.listings");
  let invalid = false;

  try {
    query = serializePropertyFilters(
      parsePublicFilters(searchParamsToURL(await searchParams)),
    ).toString();
  } catch (error) {
    if (error instanceof PropertyFilterError) invalid = true;
    else throw error;
  }
  const purpose = new URLSearchParams(query).get("purpose");

  return (
    <main id="main-content" className="property-listings">
      <section className="listings-intro" aria-labelledby="listings-heading">
        <div className="listings-architecture" aria-hidden="true" />
        <div className="public-container">
          <nav aria-label={t("breadcrumb")} className="listings-breadcrumb">
            <ol>
              <li>
                <Link href="/">{t("home")}</Link>
              </li>
              <li aria-hidden="true">/</li>
              <li aria-current="page">{t("properties")}</li>
            </ol>
          </nav>
          <PublicSectionHeader
            level={1}
            id="listings-heading"
            className="listings-heading"
            title={purpose === "rent" ? t("rent") : t("sale")}
            description={t("description")}
          />
        </div>
      </section>
      <div className="public-container listings-search-results">
        <PropertyFilters key={`filters-${query}`} query={query} />
        {invalid ? (
          <Alert className="mt-8">
            <AlertDescription>
              {t("invalid")}{" "}
              <Link
                href="/properties?purpose=sale"
                className={buttonVariants({ variant: "outline" })}
              >
                {t("clear")}
              </Link>
            </AlertDescription>
          </Alert>
        ) : (
          <Suspense
            key={`results-${query}`}
            fallback={<PropertyCardsLoading />}
          >
            <PropertyResults query={query} />
          </Suspense>
        )}
      </div>
    </main>
  );
}
