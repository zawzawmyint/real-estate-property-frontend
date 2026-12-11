import { useLocale, useTranslations } from "next-intl";
import { buttonVariants } from "@/components/ui/button-variants";
import { DataTable, type DataColumn } from "@/components/crm/data-table";
import { CollectionPagination } from "@/components/crm/collection-pagination";
import { Link } from "@/i18n/navigation";
import { NavigationPending } from "@/components/ui/navigation-pending";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/crm/status-badge";
import { Icon } from "@/components/ui/icon";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import type { PropertyList, StaffProperty } from "../data/types";
import { propertyContent } from "../shared/property-content";
import { PropertyImage } from "../shared/property-image";
import {
  formatPrice,
  serializePropertyFilters,
  type PropertyFilters,
} from "../data/filters";

export function PropertyInventory({
  result,
  filters,
  canEdit,
}: {
  result: PropertyList<StaffProperty>;
  filters: PropertyFilters;
  canEdit: boolean;
}) {
  const t = useTranslations("public.inventory");
  const status = useTranslations("public.propertyLifecycle");
  const locale = useLocale();
  const pageHref = (page: number) =>
    `/crm/properties?${serializePropertyFilters({ ...filters, page })}`;
  const filtered = Boolean(
    filters.q ||
    filters.type ||
    filters.purpose ||
    filters.publishingState ||
    filters.availability,
  );

  const columns: DataColumn<StaffProperty>[] = [
    {
      id: "property",
      header: t("property"),
      className: "w-[42%] min-w-80 whitespace-normal",
      cell: (property) => (
        <div className="flex min-w-0 items-center gap-4">
          <Cover property={property} />
          <div className="min-w-0">
            <Link
              className="line-clamp-2 break-words font-semibold text-primary underline-offset-4 hover:underline"
              href={`/crm/properties/${property.id}`}
            >
              <PropertyInventoryTitle property={property} locale={locale} />
            </Link>
            <p className="mt-1 break-words text-sm text-muted-foreground">
              {[property.community, property.city].filter(Boolean).join(", ") ||
                t("locationUnset")}
            </p>
            {property.isDemo && (
              <Badge variant="outline" className="mt-1">
                {t("demo")}
              </Badge>
            )}
          </div>
        </div>
      ),
    },
    {
      id: "price",
      header: t("price"),
      headerClassName: "text-end",
      className: "text-end tabular-nums",
      cell: (property) =>
        property.priceFils == null
          ? t("unset")
          : formatPrice(property.priceFils, property.purpose, locale),
    },
    {
      id: "state",
      header: t("state"),
      cell: (property) => (
        <StatusBadge
          tone={
            property.publishingState === "published"
              ? "success"
              : property.publishingState === "draft"
                ? "warning"
                : "neutral"
          }
        >
          {status(property.publishingState)}
        </StatusBadge>
      ),
    },
    {
      id: "availability",
      header: t("availability"),
      cell: (property) => (
        <span className="capitalize">{status(property.availability)}</span>
      ),
    },
    {
      id: "updated",
      header: t("updated"),
      className: "text-sm text-muted-foreground tabular-nums",
      cell: (property) =>
        new Date(property.updatedAt).toLocaleDateString(
          locale === "ar" ? "ar-AE" : "en-GB",
          {
            calendar: "gregory",
            numberingSystem: "latn",
            timeZone: "UTC",
          },
        ),
    },
    {
      id: "actions",
      header: t("actions"),
      headerClassName: "text-end",
      cell: (property) => <Actions property={property} canEdit={canEdit} />,
    },
  ];
  return (
    <div className="space-y-6">
      <p role="status" className="text-sm text-muted-foreground">
        {t(filtered ? "filteredCount" : "inventoryCount", {
          count: result.total,
        })}
      </p>
      <DataTable
        variant="workspace"
        rows={result.items}
        columns={columns}
        getRowKey={(property) => property.id}
        label={t("title")}
        empty={
          <Empty className="min-h-48 border">
            <EmptyHeader>
              <EmptyTitle>
                {filtered
                  ? t("noMatch")
                  : result.total
                    ? t("emptyPage")
                    : t("empty")}
              </EmptyTitle>
              <EmptyDescription>
                {filtered ? t("retry") : canEdit ? t("add") : t("wait")}
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        }
        renderMobile={(property) => (
          <article className="rounded-xl border border-border bg-card p-4">
            <div className="flex gap-3">
              <Cover property={property} />
              <div className="min-w-0">
                <Link
                  href={`/crm/properties/${property.id}`}
                  className="break-words font-semibold text-primary"
                >
                  <PropertyInventoryTitle property={property} locale={locale} />
                </Link>
                <p className="mt-1 text-sm wrap-anywhere text-muted-foreground">
                  {[property.community, property.city]
                    .filter(Boolean)
                    .join(", ") || t("locationUnset")}
                </p>
              </div>
            </div>
            <p className="my-3 text-sm font-medium">
              {property.priceFils == null
                ? t("priceUnset")
                : formatPrice(property.priceFils, property.purpose, locale)}
            </p>
            <div className="mb-3 flex flex-wrap gap-2">
              <StatusBadge
                tone={
                  property.publishingState === "published"
                    ? "success"
                    : property.publishingState === "draft"
                      ? "warning"
                      : "neutral"
                }
              >
                {status(property.publishingState)}
              </StatusBadge>
              <Badge variant="outline">{status(property.availability)}</Badge>
              {property.isDemo && <Badge variant="outline">{t("demo")}</Badge>}
            </div>
            <Actions property={property} canEdit={canEdit} />
          </article>
        )}
      />
      <CollectionPagination
        variant="workspace"
        page={result.page}
        pageSize={result.pageSize}
        total={result.total}
        href={pageHref}
      />
    </div>
  );
}

function Cover({ property }: { property: StaffProperty }) {
  const t = useTranslations("public.inventory");
  const photo = property.photos[0];

  return photo ? (
    <PropertyImage
      photo={photo}
      alt=""
      className="h-18 w-24 shrink-0 rounded-lg"
    />
  ) : (
    <div className="flex h-18 w-24 shrink-0 items-center justify-center rounded-lg bg-muted text-xs text-muted-foreground">
      {t("noPhoto")}
    </div>
  );
}

function Actions({
  property,
  canEdit,
}: {
  property: StaffProperty;
  canEdit: boolean;
}) {
  const t = useTranslations("public.inventory");
  return (
    <div className="flex flex-nowrap justify-end gap-2">
      <Link
        href={`/crm/properties/${property.id}`}
        aria-label={t("view")}
        title={t("view")}
        className={buttonVariants({
          variant: "outline",
          size: "icon",
          className: "shrink-0",
        })}
      >
        <Icon name="view" />
      </Link>
      {canEdit && (
        <Link
          href={`/crm/properties/${property.id}/edit`}
          aria-label={t("edit")}
          title={t("edit")}
          className={buttonVariants({
            variant: "outline",
            size: "icon",
            className: "shrink-0",
          })}
        >
          <Icon name="edit" />
        </Link>
      )}
      {property.publishingState === "published" &&
        property.availability === "available" && (
          <Link
            href={`/properties/${property.id}`}
            aria-label={t("viewPublic")}
            title={t("viewPublic")}
            className={buttonVariants({
              variant: "outline",
              size: "icon",
              className: "shrink-0",
            })}
          >
            <Icon name="external" />
            <NavigationPending />
          </Link>
        )}
    </div>
  );
}

function PropertyInventoryTitle({
  property,
  locale,
}: {
  property: StaffProperty;
  locale: string;
}) {
  const { text, lang, dir } = propertyContent(
    property.title,
    property.titleAr,
    locale,
  );
  return (
    <bdi lang={lang} dir={dir}>
      {text}
    </bdi>
  );
}
