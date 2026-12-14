"use client";
import { useTranslations } from "next-intl";
import { useLocaleNavigationGuard } from "@/i18n/locale-navigation-guard";
import { useRef, useState, useTransition } from "react";
import { useRouter, usePathname } from "@/i18n/navigation";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/components/ui/button-variants";
import { Icon } from "@/components/ui/icon";
import { Spinner } from "@/components/ui/spinner";
import { portalAuth } from "./native-client";
import { useClientReady } from "@/lib/use-client-ready";

export function AccountNav({ documents = false }: { documents?: boolean }) {
  const t = useTranslations("portal.navigation");
  const pathname = usePathname();
  const router = useRouter();
  const ready = useClientReady();
  const guard = useRef(false);
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState("");
  useLocaleNavigationGuard({ pending });
  function signOut() {
    if (guard.current) return;
    guard.current = true;
    startTransition(async () => {
      try {
        const result = await portalAuth.signOut();
        if (result.error) throw new Error();
        startTransition(() => {
          router.replace("/portal/login");
          router.refresh();
        });
      } catch {
        setMessage(t("signOutFailed"));
      } finally {
        guard.current = false;
      }
    });
  }
  return (
    <>
      <nav
        aria-label={t("account")}
        className="mb-6 flex flex-wrap items-center gap-1 border-b border-border pb-3"
      >
        {(
          [
            [
              "/portal/saved-properties",
              t("saved"),
              t("savedShort"),
              "properties",
            ],
            ["/portal/viewings", t("viewings"), t("viewingsShort"), "calendar"],
            ...(documents
              ? [
                  [
                    "/portal/documents",
                    t("documents"),
                    t("documents"),
                    "tasks",
                  ] as const,
                ]
              : []),
          ] as const
        ).map(([href, label, shortLabel, icon]) => (
          <Link
            key={href}
            href={href}
            aria-label={label}
            aria-current={href === pathname ? "page" : undefined}
            className={buttonVariants({
              variant: href === pathname ? "default" : "ghost",
              size: "sm",
              className: "min-w-fit flex-1 gap-2 px-2 sm:flex-none sm:px-3",
            })}
          >
            <Icon name={icon} />
            <span className="sm:hidden">{shortLabel}</span>
            <span className="hidden sm:inline">{label}</span>
          </Link>
        ))}
        <Button
          className="ms-auto w-11 shrink-0 gap-2 px-0 sm:w-auto sm:px-3"
          type="button"
          variant="ghost"
          size="sm"
          onClick={signOut}
          disabled={!ready || pending}
          aria-label={pending ? t("signingOut") : t("signOut")}
          title={pending ? t("signingOut") : t("signOut")}
          aria-busy={pending}
        >
          {pending ? <Spinner /> : <Icon name="logout" />}
          <span className="hidden sm:inline">
            {pending ? t("signingOut") : t("signOut")}
          </span>
        </Button>
      </nav>
      {message && (
        <p role="alert" className="mb-4 text-sm">
          {message}
        </p>
      )}
    </>
  );
}
export function RefreshView() {
  const t = useTranslations("portal.navigation");
  const router = useRouter();
  const ready = useClientReady();
  const [pending, startTransition] = useTransition();
  return (
    <Button
      type="button"
      size="sm"
      variant="outline"
      className="gap-2"
      disabled={pending || !ready}
      aria-busy={pending}
      onClick={() => startTransition(() => router.refresh())}
    >
      <Icon name="retry" />
      {pending ? t("refreshing") : t("refresh")}
    </Button>
  );
}
