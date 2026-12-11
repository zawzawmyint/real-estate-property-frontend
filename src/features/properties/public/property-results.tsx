import { getTranslations } from "next-intl/server";
import { buttonVariants } from "@/components/ui/button-variants";
import { Link } from "@/i18n/navigation";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { EmptyState } from "@/components/layout/empty-state";
import { getPublicProperties } from "@/lib/api/server";
import { PropertyGrid } from "./property-grid";
import { publicSaveControl } from "@/features/client-portal/public-save";
import { PropertySort } from "./property-filters";
import { PropertyPagination } from "./property-pagination";
import { PropertyRetry } from "./property-retry";
import { parsePublicFilters, serializePropertyFilters } from "../data/filters";

export async function PropertyResults({ query }: { query: string }) {
  const t = await getTranslations("public.propertyResults");
  const filters = parsePublicFilters(new URLSearchParams(query));
  const firstPage = `/properties?${serializePropertyFilters({ ...filters, page: 1 })}`;
  let result;

  try {
    result = await getPublicProperties(query);
  } catch {
    return (
      <Alert className="mt-8">
        <AlertDescription>
          {t("failed")} <PropertyRetry />
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <>
      <div className="listings-results-toolbar">
        <p role="status" className="text-sm text-muted-foreground">
          {t(filters.purpose === "rent" ? "rentCount" : "saleCount", {
            count: result.total,
          })}
        </p>
        <PropertySort query={query} />
      </div>
      {result.items.length ? (
        <PropertyGrid
          properties={result.items}
          resultsQuery={query}
          action={publicSaveControl}
        />
      ) : (
        <EmptyState title={result.total ? t("emptyPage") : t("empty")}>
          <p>{result.total ? t("firstPageHelp") : t("emptyHelp")}</p>
          <Link
            href={result.total ? firstPage : "/properties?purpose=sale"}
            className={buttonVariants({
              variant: "outline",
              className: "mt-5",
            })}
          >
            {result.total ? t("firstPage") : t("clear")}
          </Link>
        </EmptyState>
      )}
      {result.items.some((property) => property.isDemo) && (
        <p className="mt-6 text-xs leading-6 text-muted-foreground">
          {t("demo")}
        </p>
      )}
      <PropertyPagination
        query={query}
        page={result.page}
        pageSize={result.pageSize}
        total={result.total}
      />
    </>
  );
}
