"use client";

import { Suspense, use } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { LocaleSwitcher } from "@/i18n/locale-switcher";
import { usePathname } from "@/i18n/navigation";
import { useSearchParams } from "next/navigation";
import { Brand } from "@/components/layout/brand";
import { NavigationDrawer } from "@/components/layout/navigation-drawer";
import { cn } from "@/lib/utils";
import { NavigationPending } from "@/components/ui/navigation-pending";

function SiteLink({
  href,
  label,
  pathname,
}: {
  href: string;
  label: string;
  pathname?: string;
}) {
  const active = pathname === href || pathname?.startsWith(href + "/");
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "inline-flex min-h-11 items-center justify-center rounded-lg px-4 text-sm font-medium transition-colors hover:bg-muted hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring",
        active && "bg-muted text-primary ring-1 ring-inset ring-primary",
      )}
    >
      {label}
      <NavigationPending />
    </Link>
  );
}
function PortalLink({
  enabled,
  pathname,
}: {
  enabled: Promise<boolean>;
  pathname?: string;
}) {
  const t = useTranslations("common");
  return use(enabled) ? (
    <SiteLink href="/portal" label={t("clientPortal")} pathname={pathname} />
  ) : null;
}
function PublicLinks({
  purpose,
  pathname,
  portalEnabled,
}: {
  purpose?: string;
  pathname?: string;
  portalEnabled?: Promise<boolean>;
}) {
  const t = useTranslations("common");
  return (
    <nav
      aria-label={t("mainNav")}
      className="flex flex-col gap-2 lg:flex-row lg:items-center lg:gap-1"
    >
      {[
        ["sale", t("buy")],
        ["rent", t("rent")],
      ].map(([value, label]) => (
        <Link
          key={value}
          href={`/properties?purpose=${value}`}
          aria-current={purpose === value ? "page" : undefined}
          aria-label={label}
          title={label}
          className={cn(
            "inline-flex min-h-11 items-center justify-center rounded-lg px-4 text-sm font-medium transition-colors hover:bg-muted hover:text-primary",
            purpose === value &&
              "bg-muted text-primary ring-1 ring-inset ring-primary",
          )}
        >
          {label}
          <NavigationPending />
        </Link>
      ))}
      {(
        [
          ["/agents", t("agents")],
          ["/contact", t("contact")],
        ] as const
      ).map(([href, label]) => (
        <SiteLink key={href} href={href} label={label} pathname={pathname} />
      ))}
      {portalEnabled && (
        <Suspense fallback={null}>
          <PortalLink enabled={portalEnabled} pathname={pathname} />
        </Suspense>
      )}
    </nav>
  );
}

function PublicNavigation({
  portalEnabled,
}: {
  portalEnabled?: Promise<boolean>;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  return (
    <PublicLinks
      portalEnabled={portalEnabled}
      pathname={pathname}
      purpose={
        pathname === "/properties"
          ? (searchParams.get("purpose") ?? undefined)
          : undefined
      }
    />
  );
}

export function PublicHeader({
  portalEnabled,
}: { portalEnabled?: Promise<boolean> } = {}) {
  const t = useTranslations("common");
  const links = (
    <Suspense fallback={<PublicLinks portalEnabled={portalEnabled} />}>
      <PublicNavigation portalEnabled={portalEnabled} />
    </Suspense>
  );

  return (
    <header className="public-header">
      <div className="public-container flex min-h-[72px] items-center justify-between gap-3 py-3 lg:min-h-20">
        <Brand inverse compactOnNarrowScreens />
        <div className="ms-auto flex shrink-0 items-center gap-1 sm:gap-2 lg:gap-4">
          <div className="hidden lg:block">{links}</div>
          <LocaleSwitcher inverse />
          <div className="lg:hidden">
            <NavigationDrawer
              title={t("explore")}
              desktopQuery="(min-width: 1024px)"
            >
              {links}
            </NavigationDrawer>
          </div>
        </div>
      </div>
    </header>
  );
}
