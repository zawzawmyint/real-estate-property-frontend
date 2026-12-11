import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { redirect } from "@/i18n/navigation";
import { EmptyState } from "@/components/layout/empty-state";
import { CollectionPagination } from "@/components/crm/collection-pagination";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button-variants";
import { PropertyCard } from "@/features/properties/public/property-card";
import { getSaves, getViewings, requireClient, PortalError } from "./server";
import { RefreshView } from "./account-nav";
import { SaveButton } from "./save-button";
import { accountHome, viewingTime } from "./input";

async function errorResult(error: unknown, path: string) {
  const t = await getTranslations("portal.results");
  if (error instanceof PortalError && [401, 403].includes(error.status))
    redirect({
      href: "/portal/login?returnTo=" + encodeURIComponent(path),
      locale: await getLocale(),
    });
  return (
    <Alert variant="destructive">
      <AlertDescription>
        {t("failed")} <RefreshView />
      </AlertDescription>
    </Alert>
  );
}
export async function SavedResults({ page }: { page: number }) {
  const t = await getTranslations("portal.results");
  const client = await requireClient(accountHome);
  let result;
  try {
    result = await getSaves(page);
  } catch (error) {
    return errorResult(error, accountHome);
  }
  const lastPage = Math.max(1, Math.ceil(result.total / result.pageSize));
  if (page > lastPage)
    redirect({
      href: accountHome + "?page=" + lastPage,
      locale: await getLocale(),
    });
  return (
    <div className="space-y-6">
      {result.total >= 200 && (
        <Alert>
          <AlertDescription>{t("max")}</AlertDescription>
        </Alert>
      )}
      {result.items.length ? (
        <div
          className="listing-property-grid"
          role="list"
          aria-label={t("saved")}
        >
          {result.items.map((item) => {
            const action = (
              <SaveButton
                key={client.id}
                id={item.propertyId}
                clientId={client.id}
                returnTo={accountHome}
                initialSaved
              />
            );
            return item.available && item.property ? (
              <PropertyCard
                key={item.propertyId}
                property={item.property}
                compact
                action={action}
              />
            ) : (
              <article
                key={item.propertyId}
                role="listitem"
                className="space-y-3 rounded-xl border border-border bg-card p-5"
              >
                <h2 className="font-semibold">{t("unavailable")}</h2>
                <p className="text-sm text-muted-foreground">
                  {t("notListed")}
                </p>
                {action}
              </article>
            );
          })}
        </div>
      ) : (
        <EmptyState title={t("emptySaved")}>
          <p>{t("saveInstructions")}</p>
          <Link
            className={buttonVariants({
              variant: "outline",
              className: "mt-4",
            })}
            href="/properties"
          >
            {t("browse")}
          </Link>
        </EmptyState>
      )}
      <CollectionPagination
        {...result}
        href={(p) => accountHome + "?page=" + p}
      />
    </div>
  );
}
export async function ViewingResults({
  page,
  scope,
}: {
  page: number;
  scope: "upcoming" | "history";
}) {
  const t = await getTranslations("portal.results");
  const locale = await getLocale();
  let result;
  try {
    result = await getViewings(scope, page);
  } catch (error) {
    return errorResult(error, "/portal/viewings");
  }
  const href = (p: number) => "/portal/viewings?scope=" + scope + "&page=" + p;
  const lastPage = Math.max(1, Math.ceil(result.total / result.pageSize));
  if (page > lastPage)
    redirect({ href: href(lastPage), locale: await getLocale() });
  return (
    <div className="space-y-5">
      {result.items.length ? (
        <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
          {result.items.map((item) => (
            <li
              key={item.id}
              className="flex flex-wrap items-start justify-between gap-3 p-4 sm:p-5"
            >
              <div className="min-w-0 flex-1 space-y-1">
                <h2 className="font-semibold break-words">
                  {item.property.publicUrl &&
                  /^\/properties\/[\da-f-]+$/i.test(item.property.publicUrl) ? (
                    <Link
                      className="text-primary underline underline-offset-4"
                      href={item.property.publicUrl}
                    >
                      <bdi>{item.property.title}</bdi>
                    </Link>
                  ) : (
                    item.property.title
                  )}
                </h2>
                {item.property.location && (
                  <p className="break-words text-sm text-muted-foreground">
                    <bdi>{item.property.location}</bdi>
                  </p>
                )}
                <p className="text-sm">
                  {viewingTime(item.startsAt, item.endsAt, locale)}
                </p>
              </div>
              <Badge className="capitalize" variant="secondary">
                {t(item.status)}
              </Badge>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          title={scope === "upcoming" ? t("emptyUpcoming") : t("emptyHistory")}
        >
          <p>{scope === "upcoming" ? t("upcomingHelp") : t("historyHelp")}</p>
        </EmptyState>
      )}
      <CollectionPagination {...result} href={href} />
    </div>
  );
}
