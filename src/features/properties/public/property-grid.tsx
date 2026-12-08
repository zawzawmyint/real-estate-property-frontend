import { PropertyCard } from "./property-card";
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
  return (
    <div
      className={home ? "home-property-grid" : "listing-property-grid"}
      role={home ? undefined : "list"}
      aria-label={home ? undefined : "Properties"}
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
