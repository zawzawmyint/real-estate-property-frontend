"use client";
import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter } from "next/navigation";
import { useClientReady } from "@/lib/use-client-ready";
import { createLocaleGuard, type GuardFlags } from "./guard-state";
import {
  isSecretEntry,
  hasUncapturedSecret,
  switchDestination,
  writePreference,
} from "./locale-preference";
import type { AppLocale } from "./routing";
type GuardContext = {
  registry: ReturnType<typeof createLocaleGuard>;
  ready: boolean;
  requestLocaleChange: (locale: AppLocale) => Promise<boolean>;
};
const Context = createContext<GuardContext | null>(null);
export function LocaleNavigationProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [registry] = useState(createLocaleGuard);
  const locale = useLocale() as AppLocale;
  const t = useTranslations("common");
  const ready = useClientReady();
  const router = useRouter();
  const pathname = usePathname();
  useEffect(() => {
    if (!isSecretEntry(pathname)) writePreference(locale);
  }, [locale, pathname]);
  const context = useMemo(
    () => ({
      registry,
      ready,
      requestLocaleChange: async (target: AppLocale) => {
        if (
          !ready ||
          locale === target ||
          hasUncapturedSecret(new URL(window.location.href))
        )
          return false;
        return registry.request(
          () => window.confirm(t("discard")),
          () => {
            const url = new URL(window.location.href);
            if (hasUncapturedSecret(url)) return false;
            writePreference(target);
            router.replace(switchDestination(url, target), { scroll: false });
          },
        );
      },
    }),
    [registry, ready, locale, t, router],
  );
  return <Context.Provider value={context}>{children}</Context.Provider>;
}
export function useLocaleNavigationGuard({
  dirty = false,
  pending = false,
  uncertain = false,
  sensitiveToken = false,
}: GuardFlags) {
  const registry = useContext(Context)?.registry;
  const [owner] = useState(() => Symbol("form"));
  useLayoutEffect(() => {
    registry?.register(owner, { dirty, pending, uncertain, sensitiveToken });
    return () => registry?.remove(owner);
  }, [registry, owner, dirty, pending, uncertain, sensitiveToken]);
}
export function useLocaleChange() {
  return useContext(Context);
}
