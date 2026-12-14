import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { PublicSectionHeader } from "@/components/layout/public-section-header";
import { PublicSearchPanel } from "@/components/layout/public-search-panel";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { NavigationPending } from "@/components/ui/navigation-pending";
import { Skeleton } from "@/components/ui/skeleton";
import { PropertyFilters } from "./property-filters";
import { PropertyGrid } from "./property-grid";
import { publicSaveControl } from "@/features/client-portal/public-save";
import { PropertyRetry } from "./property-retry";
import type { getPublicProperties } from "@/lib/api/server";

function BrowseLink({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <Link href={href} className="home-text-link">
      {children}
      <span aria-hidden="true" className="cn-rtl-flip">
        →
      </span>
      <NavigationPending />
    </Link>
  );
}

// These photographs illustrate the agency's locations, rather than listing inventory.
function EditorialPhoto({
  name,
  priority = false,
}: {
  name: string;
  priority?: boolean;
}) {
  const dimensions =
    name === "hero"
      ? { width: 1600, height: 914 }
      : name === "guidance"
        ? { width: 1000, height: 667 }
        : { width: 800, height: 533 };

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/images/homepage/${name}.webp`}
      alt=""
      width={dimensions.width}
      height={dimensions.height}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
      decoding="async"
    />
  );
}

export function HomeHero() {
  const t = useTranslations("public.home");
  return (
    <section aria-labelledby="home-heading" className="home-hero-section">
      <div className="home-hero">
        <div className="public-container home-hero-copy">
          <h1 id="home-heading" className="display-heading">
            {t("hero")}
          </h1>
          <p>{t("heroSummary")}</p>
        </div>
        <EditorialPhoto name="hero" priority />
      </div>
      <div className="public-container home-search-wrap">
        <PublicSearchPanel treatment="hero" className="home-search-dock">
          <PropertyFilters home />
        </PublicSearchPanel>
      </div>
    </section>
  );
}

function HomeFeaturedHeader() {
  const t = useTranslations("public.home");
  return (
    <PublicSectionHeader
      level={2}
      id="featured-heading"
      eyebrow={t("curated")}
      title={t("featured")}
      actions={
        <div className="home-featured-intro">
          <p>{t("featuredSummary")}</p>
          <BrowseLink href="/properties?purpose=sale">{t("all")}</BrowseLink>
        </div>
      }
    />
  );
}

export function HomeFeaturedLoading() {
  const t = useTranslations("public.home");
  return (
    <section
      aria-labelledby="featured-heading"
      className="home-featured home-section"
    >
      <HomeFeaturedHeader />
      <div role="status" aria-label={t("loadingAria")}>
        <span className="sr-only">{t("loading")}</span>
        <div className="home-property-grid" aria-hidden="true">
          {[0, 1, 2].map((index) => (
            <div key={index} className="home-property-card">
              <Skeleton className="home-property-photo" />
              <div className="home-property-placeholder">
                <Skeleton className="h-6 w-3/4" />
                <Skeleton className="mt-3 h-4 w-1/2" />
                <Skeleton className="mt-3 h-4 w-2/3" />
              </div>
            </div>
          ))}
        </div>
        <Skeleton aria-hidden="true" className="mt-5 h-5 w-full max-w-2xl" />
      </div>
    </section>
  );
}

export async function HomeFeatured({
  featured,
}: {
  featured: Promise<Awaited<ReturnType<typeof getPublicProperties>> | null>;
}) {
  const t = await getTranslations("public.home");
  const collection = await featured;
  return (
    <section
      aria-labelledby="featured-heading"
      className="home-featured home-section"
    >
      <HomeFeaturedHeader />
      {collection === null ? (
        <Alert>
          <AlertDescription>
            {t("failed")} <PropertyRetry />
          </AlertDescription>
        </Alert>
      ) : collection.items.length === 0 ? (
        <div className="home-featured-empty">
          <h3 className="display-heading">{t("empty")}</h3>
          <p>{t("emptyHelp")}</p>
          <BrowseLink href="/properties?purpose=sale">{t("browse")}</BrowseLink>
        </div>
      ) : (
        <>
          <PropertyGrid
            properties={collection.items}
            home
            action={publicSaveControl}
          />
          {collection.items.some((property) => property.isDemo) && (
            <p className="home-demo-note">{t("demo")}</p>
          )}
        </>
      )}
    </section>
  );
}

const homeTypes = [
  ["apartment"],
  ["villa"],
  ["townhouse"],
  ["penthouse"],
] as const;
const communities = [
  ["dubai-marina", "Dubai Marina"],
  ["downtown-dubai", "Downtown Dubai"],
  ["palm-jumeirah", "Palm Jumeirah"],
] as const;

export function HomeDiscovery() {
  const t = useTranslations("public.home");
  return (
    <>
      <section
        aria-labelledby="home-types-heading"
        className="home-types home-section"
      >
        <h2 id="home-types-heading" className="home-eyebrow">
          {t("lifestyle")}
        </h2>
        <div className="home-types-grid">
          {homeTypes.map(([type]) => (
            <Link
              key={type}
              href={`/properties?purpose=sale&type=${type}`}
              aria-label={t("typeBrowse", { title: t(type) })}
            >
              <h3 className="display-heading">{t(type)}</h3>
              <p>{t(`${type}Description`)}</p>
              <span aria-hidden="true" className="cn-rtl-flip">
                →
              </span>
              <NavigationPending />
            </Link>
          ))}
        </div>
        <p className="home-sale-note">{t("sale")}</p>
      </section>
      <section
        aria-labelledby="communities-heading"
        className="home-communities home-section"
      >
        <PublicSectionHeader
          level={2}
          id="communities-heading"
          eyebrow={t("areas")}
          title={t("neighbourhoods")}
          actions={
            <BrowseLink href="/properties?purpose=sale">
              {t("browseSale")}
            </BrowseLink>
          }
        />
        <div className="home-community-grid">
          {communities.map(([image, name]) => (
            <Link
              key={image}
              href={`/properties?purpose=sale&location=${encodeURIComponent(name)}`}
              aria-label={t("communityBrowse", { name: t(image) })}
              className="home-community"
            >
              <EditorialPhoto name={image} />
              <div>
                <h3>{t(image)}</h3>
                <p>{t(`${image}Description`)}</p>
              </div>
              <span
                aria-hidden="true"
                className="home-community-arrow cn-rtl-flip"
              >
                →
              </span>
              <NavigationPending />
            </Link>
          ))}
        </div>
      </section>
      <section
        aria-labelledby="guidance-heading"
        className="home-guidance home-section"
      >
        <div>
          <p className="home-eyebrow">{t("agents")}</p>
          <div className="home-guidance-photo">
            <EditorialPhoto name="guidance" />
          </div>
        </div>
        <div className="home-guidance-copy">
          <PublicSectionHeader
            level={2}
            id="guidance-heading"
            title={t("guidanceTitle")}
            description={t("guidanceDescription")}
          />
          <p>{t("guidance")}</p>
          <div className="home-guidance-actions">
            <BrowseLink href="/agents">{t("meet")}</BrowseLink>
            <BrowseLink href="/contact">{t("contact")}</BrowseLink>
          </div>
        </div>
      </section>
    </>
  );
}
