import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { type StaffProperty } from "../data/types";
import { formatArea, formatPrice } from "../data/filters";
import { PropertyFormSection } from "./property-form-section";
import { propertyContent } from "../shared/property-content";
import { PropertyImage } from "../shared/property-image";

export function PropertyReadOnly({
  property,
  canEdit = false,
}: {
  property: StaffProperty;
  canEdit?: boolean;
}) {
  const t = useTranslations("public.propertyReadOnly");
  const status = useTranslations("public.propertyLifecycle");
  const p = useTranslations("public.property");
  const locale = useLocale();
  const title = propertyContent(property.title, property.titleAr, locale);
  const description =
    property.description || (locale === "ar" && property.descriptionAr)
      ? propertyContent(
          property.description ?? "",
          property.descriptionAr,
          locale,
        )
      : null;
  return (
    <div className="space-y-6">
      {!canEdit && (
        <Alert>
          <AlertDescription>{t("readOnly")}</AlertDescription>
        </Alert>
      )}
      <PropertyFormSection title={t("details")}>
        <dl className="grid gap-5 sm:grid-cols-2">
          {(
            [
              [
                t("title"),
                <bdi key="title" lang={title.lang} dir={title.dir}>
                  {title.text}
                </bdi>,
              ],
              [t("purpose"), status(property.purpose)],
              [t("type"), property.type ? p(property.type) : null],
              [
                t("price"),
                property.priceFils == null
                  ? null
                  : formatPrice(property.priceFils, property.purpose, locale),
              ],
              [
                t("location"),
                [property.community, property.city].filter(Boolean).join(", "),
              ],
              [
                t("beds"),
                property.bedrooms == null
                  ? null
                  : p("beds", { count: property.bedrooms }),
              ],
              [t("baths"), property.bathrooms],
              [
                t("area"),
                property.areaSqft == null
                  ? null
                  : formatArea(property.areaSqft, locale),
              ],
              [t("state"), status(property.publishingState)],
              [t("availability"), status(property.availability)],
            ] satisfies [string, React.ReactNode][]
          ).map(([label, value]) => (
            <div key={label}>
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="mt-1 font-medium">{value ?? t("unset")}</dd>
            </div>
          ))}
        </dl>
        <p
          lang={description?.lang}
          dir={description?.dir}
          className="mt-6 whitespace-pre-line text-sm leading-7"
        >
          {description?.text ?? t("noDescription")}
        </p>
      </PropertyFormSection>
      {canEdit && (
        <PropertyFormSection title={t("owner")}>
          <dl className="grid gap-5 sm:grid-cols-2">
            <div>
              <dt className="text-sm text-muted-foreground">
                {t("ownerName")}
              </dt>
              <dd className="mt-1 font-medium">
                {property.ownerName ?? t("unset")}
              </dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">
                {t("ownerPhone")}
              </dt>
              <dd className="mt-1 font-medium">
                {property.ownerPhone ? (
                  <bdi dir="ltr">{property.ownerPhone}</bdi>
                ) : (
                  t("unset")
                )}
              </dd>
            </div>
          </dl>
        </PropertyFormSection>
      )}
      <PropertyFormSection title={t("photos")}>
        {property.photos.length === 0 && (
          <p className="text-sm text-muted-foreground">{t("noPhotos")}</p>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          {property.photos.map((photo, index) => (
            <div key={photo.id}>
              <PropertyImage
                photo={photo}
                alt={t("photo", { title: title.text, number: index + 1 })}
                className="aspect-[4/3] w-full rounded-lg"
              />
            </div>
          ))}
        </div>
      </PropertyFormSection>
      <Link href="/crm/properties" className="text-primary underline">
        {t("back")}
      </Link>
    </div>
  );
}
