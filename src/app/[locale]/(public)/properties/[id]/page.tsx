import { getLocale, getTranslations } from "next-intl/server";
import { cache } from "react";
import type { Metadata } from "next";
import { Link, getPathname } from "@/i18n/navigation";
import { propertyContent } from "@/features/properties/shared/property-content";
import { notFound } from "next/navigation";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Icon } from "@/components/ui/icon";
import { PropertyInquiryCard } from "@/features/leads/public/property-inquiry-card";
import { getPublicProperty } from "@/lib/api/server";
import { PropertyApiError } from "@/features/properties/data/request";
import {
  formatArea,
  formatPrice,
  parsePublicFilters,
  serializePropertyFilters,
} from "@/features/properties/data/filters";
import { PropertyGallery } from "@/features/properties/public/property-gallery";
import { publicSaveControl } from "@/features/client-portal/public-save";
import { PropertyDetails } from "@/features/properties/public/property-details";
import { PropertyRetry } from "@/features/properties/public/property-retry";
import { propertyIdSchema } from "@/features/properties/data/action-input";

const readProperty = cache(getPublicProperty);

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const locale = await getLocale();
  const t = await getTranslations("public.propertyPage");
  const property = propertyIdSchema.safeParse(id).success
    ? await readProperty(id).catch(() => null)
    : null;
  if (!property)
    return { title: t("defaultTitle"), description: t("defaultDescription") };

  const href = `/properties/${property.id}`;
  return {
    title: propertyContent(property.title, property.titleAr, locale).text,
    description: propertyContent(
      property.description,
      property.descriptionAr,
      locale,
    ).text,
    alternates: {
      canonical: getPathname({ href, locale }),
      languages: {
        en: getPathname({ href, locale: "en" }),
        ar: getPathname({ href, locale: "ar" }),
      },
    },
  };
}

export default async function PropertyPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  const t = await getTranslations("public.propertyPage");
  const p = await getTranslations("public.property");
  const locale = await getLocale();

  if (!propertyIdSchema.safeParse(id).success) notFound();

  const { from } = await searchParams;
  let resultsQuery = "";

  if (typeof from === "string" && from.length <= 2000) {
    try {
      resultsQuery = serializePropertyFilters(
        parsePublicFilters(new URLSearchParams(from)),
      ).toString();
    } catch {
      /* A tampered return query must never become a navigation target. */
    }
  }

  const back = `/properties${resultsQuery ? `?${resultsQuery}` : "?purpose=sale"}`;
  let property;

  try {
    property = await readProperty(id);
  } catch (error) {
    if (error instanceof PropertyApiError && error.status === 404) notFound();

    return (
      <main id="main-content" className="public-container py-16">
        <h1 className="display-heading text-4xl">{t("failed")}</h1>
        <Alert className="mt-6 max-w-2xl">
          <AlertDescription>
            {t("service")} <PropertyRetry />
          </AlertDescription>
        </Alert>
        <Link
          href={back}
          className="mt-6 inline-flex min-h-11 items-center text-sm font-medium text-primary underline underline-offset-4"
        >
          {t("back")}
        </Link>
      </main>
    );
  }

  const title = propertyContent(property.title, property.titleAr, locale);
  const description = propertyContent(
    property.description,
    property.descriptionAr,
    locale,
  );

  return (
    <main id="main-content" className="public-container property-detail">
      <Link href={back} className="property-detail-back">
        <span aria-hidden="true" className="cn-rtl-flip">
          ←
        </span>
        {resultsQuery ? t("results") : t("back")}
      </Link>
      <PropertyGallery
        photos={property.photos}
        title={title.text}
        titleLanguage={title.lang}
        purpose={property.purpose}
      />
      <header className="property-detail-heading">
        <div className="property-detail-labels">
          <span className="capitalize text-muted-foreground">
            {p(property.type)}
          </span>
          {property.isDemo && <Badge variant="outline">{t("demo")}</Badge>}
        </div>
        <h1
          lang={title.lang}
          dir={title.dir}
          className="display-heading property-detail-title"
        >
          {title.text}
        </h1>
      </header>
      {publicSaveControl(property.id)}
      <div className="property-detail-layout">
        <article className="min-w-0">
          <p className="property-detail-location">
            <Icon name="location" />
            <span>
              <bdi>{property.community}</bdi>, <bdi>{property.city}</bdi>
            </span>
          </p>
          <p className="property-detail-price">
            {formatPrice(property.priceFils, property.purpose, locale)}
          </p>
          <dl className="property-detail-facts">
            <div>
              <dt>
                <Icon name="bed" />
                <span className="sr-only">{t("bedrooms")}</span>
              </dt>
              <dd>{p("beds", { count: property.bedrooms })}</dd>
            </div>
            <div>
              <dt>
                <Icon name="bath" />
                <span className="sr-only">{t("bathrooms")}</span>
              </dt>
              <dd>{p("baths", { count: property.bathrooms })}</dd>
            </div>
            <div>
              <dt>
                <Icon name="area" />
                <span className="sr-only">{t("area")}</span>
              </dt>
              <dd>{formatArea(property.areaSqft, locale)}</dd>
            </div>
          </dl>
          {property.isDemo && (
            <Alert className="property-detail-demo">
              <AlertDescription>{t("demoNotice")}</AlertDescription>
            </Alert>
          )}
          <section
            className="property-detail-about"
            aria-labelledby="about-heading"
          >
            <h2 id="about-heading" className="display-heading text-3xl">
              {t("about")}
            </h2>
            {locale === "ar" && description.lang === "en" && (
              <p className="text-sm text-muted-foreground">
                {t("englishDescription")}
              </p>
            )}
            <p
              lang={description.lang}
              dir={description.dir}
              className="property-detail-description"
            >
              {description.text}
            </p>
          </section>
          <PropertyDetails property={property} />
        </article>
        <PropertyInquiryCard propertyId={property.id} />
      </div>
    </main>
  );
}
