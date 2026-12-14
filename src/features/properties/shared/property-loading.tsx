import { useTranslations } from "next-intl";
import { Skeleton } from "@/components/ui/skeleton";
import { BuildingLoader } from "@/components/ui/building-loader";
import { PropertyImagePlaceholder } from "./property-image-placeholder";

export function PropertyInventoryLoading() {
  const t = useTranslations("public.propertyLoading");
  return (
    <div role="status" aria-label={t("inventoryLabel")} className="space-y-6">
      <span className="sr-only">{t("inventory")}</span>
      <div aria-hidden="true" className="flex items-center gap-3 text-primary">
        <BuildingLoader className="size-16" />
        <span className="text-sm text-muted-foreground">{t("inventory")}</span>
      </div>
      <div aria-hidden="true" className="space-y-6">
        <Skeleton className="h-5 w-48" />
        <div className="overflow-hidden rounded-xl border border-border bg-card">
          <div className="hidden grid-cols-6 gap-4 border-b border-border p-4 md:grid">
            {[0, 1, 2, 3, 4, 5].map((column) => (
              <Skeleton key={column} className="h-4 w-3/4" />
            ))}
          </div>
          {[0, 1, 2, 3].map((row) => (
            <div
              key={row}
              className="grid gap-4 border-b border-border p-4 last:border-0 md:grid-cols-6 md:items-center"
            >
              <div className="flex items-center gap-3">
                <Skeleton className="h-16 w-20 shrink-0 rounded-lg" />
                <Skeleton className="h-4 w-20" />
              </div>
              {[0, 1, 2, 3, 4].map((column) => (
                <Skeleton key={column} className="h-4 w-3/4" />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function PropertyCardsLoading() {
  const t = useTranslations("public.propertyLoading");
  return (
    <div role="status" className="mt-10" aria-label={t("label")}>
      <span className="sr-only">{t("loading")}</span>
      <div
        aria-hidden="true"
        className="mb-6 flex items-center gap-3 text-primary"
      >
        <BuildingLoader className="size-16" />
        <span className="text-sm text-muted-foreground">{t("loading")}</span>
      </div>
      <div aria-hidden="true" className="listing-property-grid">
        {[0, 1, 2].map((item) => (
          <div key={item} className="listing-property-card">
            <PropertyImagePlaceholder className="listing-property-photo" />
            <div className="listing-property-content gap-4">
              <Skeleton className="h-8 w-2/3" />
              <Skeleton className="h-7 w-5/6" />
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="mt-auto h-11 w-40 self-end" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
