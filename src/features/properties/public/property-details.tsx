import { useLocale, useTranslations } from "next-intl";
import { Icon } from "@/components/ui/icon";
import type { PublicPropertyDetail } from "../data/types";
import { formatArea } from "../data/filters";

export function PropertyDetails({
  property,
}: {
  property: PublicPropertyDetail;
}) {
  const t = useTranslations("public.property");
  const locale = useLocale();
  const facts = [
    { label: t("type"), value: t(property.type), icon: "properties" },
    { label: t("bathrooms"), value: property.bathrooms, icon: "bath" },
    {
      label: t("location"),
      value: `${property.community}, ${property.city}`,
      icon: "location",
    },
    {
      label: t("size"),
      value: formatArea(property.areaSqft, locale),
      icon: "area",
    },
    {
      label: t("bedrooms"),
      value: t("beds", { count: property.bedrooms }),
      icon: "bed",
    },
  ] as const;

  return (
    <section
      className="property-detail-information"
      aria-labelledby="property-details-heading"
    >
      <h2 id="property-details-heading" className="display-heading text-3xl">
        {t("details")}
      </h2>
      <dl className="property-detail-information-grid">
        {facts.map((fact) => (
          <div key={fact.label}>
            <dt>
              <Icon name={fact.icon} />
              {fact.label}
            </dt>
            <dd>{fact.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
