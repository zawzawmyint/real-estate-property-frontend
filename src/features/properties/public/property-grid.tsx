import { PropertyCard } from "./property-card";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import type { PublicPropertySummary } from "../data/types";

export function PropertyGrid({
  properties,
  resultsQuery,
  home = false,
  action,
}: {
  properties: readonly PublicPropertySummary[];
  resultsQuery?: string;
  home?: boolean;
  action?: (propertyId: string) => ReactNode;
}) {
  const t = useTranslations("common");
  return (
    <div
      className={home ? "home-property-grid" : "listing-property-grid"}
      role={home ? undefined : "list"}
      aria-label={home ? undefined : t("properties")}
    >
      {properties.map((property) => (
        <PropertyCard
          key={property.id}
          property={property}
          resultsQuery={resultsQuery}
          home={home}
          action={action?.(property.id)}
        />
      ))}
    </div>
  );
}
