import Link from "next/link";
import { redirect } from "next/navigation";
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

function errorResult(error: unknown, path: string) {
  if (error instanceof PortalError && [401, 403].includes(error.status))
    redirect("/portal/login?returnTo=" + encodeURIComponent(path));
  return (
    <Alert variant="destructive">
      <AlertDescription>
        We couldn’t load this list. <RefreshView />
      </AlertDescription>
    </Alert>
  );
}
export async function SavedResults({ page }: { page: number }) {
  const client = await requireClient(accountHome);
  let result;
  try {
    result = await getSaves(page);
  } catch (error) {
    return errorResult(error, accountHome);
  }
  const lastPage = Math.max(1, Math.ceil(result.total / result.pageSize));
  if (page > lastPage) redirect(accountHome + "?page=" + lastPage);
  return (
    <div className="space-y-6">
      {result.total >= 200 && (
        <Alert>
          <AlertDescription>
            You have reached the limit of 200 saved properties. Remove one to
            save another.
          </AlertDescription>
        </Alert>
      )}
      {result.items.length ? (
        <div
          className="listing-property-grid"
          role="list"
          aria-label="Saved properties"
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
                <h2 className="font-semibold">Unavailable property</h2>
                <p className="text-sm text-muted-foreground">
                  This home is no longer listed.
                </p>
                {action}
              </article>
            );
          })}
        </div>
      ) : (
        <EmptyState title="No saved properties yet">
          <p>Save a home while you browse to find it here.</p>
          <Link
            className={buttonVariants({
              variant: "outline",
              className: "mt-4",
            })}
            href="/properties"
          >
            Browse properties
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
  let result;
  try {
    result = await getViewings(scope, page);
  } catch (error) {
    return errorResult(error, "/portal/viewings");
  }
  const href = (p: number) => "/portal/viewings?scope=" + scope + "&page=" + p;
  const lastPage = Math.max(1, Math.ceil(result.total / result.pageSize));
  if (page > lastPage) redirect(href(lastPage));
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
                      {item.property.title}
                    </Link>
                  ) : (
                    item.property.title
                  )}
                </h2>
                {item.property.location && (
                  <p className="break-words text-sm text-muted-foreground">
                    {item.property.location}
                  </p>
                )}
                <p className="text-sm">
                  {viewingTime(item.startsAt, item.endsAt)}
                </p>
              </div>
              <Badge className="capitalize" variant="secondary">
                {item.status}
              </Badge>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          title={
            scope === "upcoming" ? "No upcoming viewings" : "No viewing history"
          }
        >
          <p>
            {scope === "upcoming"
              ? "Viewings arranged by your agent will appear here once your account is connected."
              : "Past, completed and cancelled appointments appear here."}
          </p>
        </EmptyState>
      )}
      <CollectionPagination {...result} href={href} />
    </div>
  );
}
