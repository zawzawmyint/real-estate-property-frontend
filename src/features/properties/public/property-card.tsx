import { useTranslations } from "next-intl";
import { useLocale } from "next-intl";
import { propertyContent } from "../shared/property-content";
import { Link } from "@/i18n/navigation";
import type { ReactNode } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { type PublicPropertySummary } from "../data/types";
import { formatArea, formatPrice } from "../data/filters";
import { PropertyImage } from "../shared/property-image";
import { NavigationPending } from "@/components/ui/navigation-pending";
import { buttonVariants } from "@/components/ui/button-variants";
import { cn } from "@/lib/utils";

export function PropertyCard({
  property,
  resultsQuery,
  home = false,
  compact = false,
  action,
}: {
  property: PublicPropertySummary;
  resultsQuery?: string;
  home?: boolean;
  compact?: boolean;
  action?: ReactNode;
}) {
  const locale = useLocale();
  const t = useTranslations("public.property");
  const title = propertyContent(property.title, property.titleAr, locale);
  const href = `/properties/${property.id}${resultsQuery ? `?from=${encodeURIComponent(resultsQuery)}` : ""}`;

  if (!home)
    return (
      <Card
        className={cn(
          "listing-property-card",
          compact && "saved-property-card",
        )}
        data-testid="property-card"
        role="listitem"
      >
        <div className="listing-property-media">
          <PropertyImage
            photo={property.coverPhoto}
            alt={t("cover", { title: title.text })}
            className="listing-property-photo"
          />
          {property.isDemo && (
            <Badge className="absolute start-4 top-4 border-0 bg-card text-foreground shadow-sm">
              {t("demo")}
            </Badge>
          )}
        </div>
        <CardContent className="listing-property-content">
          <p className="listing-property-price">
            {formatPrice(property.priceFils, property.purpose, locale)}
          </p>
          <h2
            lang={title.lang}
            dir={title.dir}
            className="listing-property-title"
          >
            {title.text}
          </h2>
          <p className="listing-property-location">
            <bdi>{property.community}</bdi>, <bdi>{property.city}</bdi>
          </p>
          <p className="listing-property-category">
            {t(property.type)}
            <span aria-hidden="true"> · </span>
            {property.purpose === "rent" ? t("rentYear") : t("sale")}
          </p>
          <ul className="listing-property-facts" aria-label={t("features")}>
            <li>{t("beds", { count: property.bedrooms })}</li>
            <li>{t("baths", { count: property.bathrooms })}</li>
            <li>{formatArea(property.areaSqft, locale)}</li>
          </ul>
          {property.isDemo && (
            <p className="listing-property-disclosure">{t("illustrative")}</p>
          )}
          <div className={compact ? "saved-property-actions" : "contents"}>
            <Link
              href={href}
              aria-label={t("viewNamed", { title: title.text })}
              className={cn(
                buttonVariants({ variant: "outline" }),
                "listing-property-link",
              )}
            >
              {t("view")}{" "}
              <span aria-hidden="true" className="cn-rtl-flip">
                →
              </span>
              <NavigationPending />
            </Link>
            {action}
          </div>
        </CardContent>
      </Card>
    );

  return (
    <Card className="home-property-card" data-testid="property-card">
      <Link
        href={href}
        className="group block h-full"
        aria-label={t("viewNamed", { title: title.text })}
      >
        <NavigationPending />
        <div className="relative overflow-hidden">
          <PropertyImage
            photo={property.coverPhoto}
            alt={t("cover", { title: title.text })}
            className="home-property-photo"
          />
          <Badge className="absolute start-4 top-4 border-0 bg-card text-foreground shadow-sm">
            {property.purpose === "rent" ? t("rent") : t("sale")}
          </Badge>
          {property.isDemo && (
            <Badge className="absolute end-4 bottom-4 border-0 bg-card text-foreground shadow-sm">
              {t("demo")}
            </Badge>
          )}
        </div>
        <CardContent className="px-5 py-5">
          <p className="text-xl font-semibold tracking-tight">
            {formatPrice(property.priceFils, property.purpose, locale)}
          </p>
          <h3
            lang={title.lang}
            dir={title.dir}
            className="mt-2 line-clamp-2 text-base leading-6 font-medium break-words group-hover:text-primary"
          >
            {title.text}
          </h3>
          <p className="mt-3 line-clamp-2 text-sm leading-6 break-words text-muted-foreground">
            <bdi>{property.community}</bdi>, <bdi>{property.city}</bdi>
          </p>
          {property.isDemo && (
            <p className="mt-2 text-xs text-muted-foreground">
              {t("illustrative")}
            </p>
          )}
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border pt-4 text-xs text-muted-foreground">
            <span>{t("beds", { count: property.bedrooms })}</span>
            <span>{t("baths", { count: property.bathrooms })}</span>
            <span>{formatArea(property.areaSqft, locale)}</span>
          </div>
        </CardContent>
      </Link>
      {action && (
        <div className="has-[a,button]:px-5 has-[a,button]:pb-4">{action}</div>
      )}
    </Card>
  );
}
