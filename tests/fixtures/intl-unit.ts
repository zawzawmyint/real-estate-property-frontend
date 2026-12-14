import { vi } from "vitest";
vi.mock("server-only", () => ({}));

// Existing feature units render isolated components. Use real ICU formatting with
// deterministic English messages; browser tests exercise the request providers.
vi.mock("next-intl", async (importOriginal) => {
  const actual = await importOriginal<typeof import("next-intl")>();
  const messages = {
    common: (await import("../../messages/en/common.json")).default,
    public: (await import("../../messages/en/public.json")).default,
    portal: (await import("../../messages/en/portal.json")).default,
    crm: (await import("../../messages/en/crm.json")).default,
  };
  return {
    ...actual,
    useLocale: () => "en",
    useTranslations: (namespace?: "common" | "public" | "portal" | "crm") =>
      actual.createTranslator({
        locale: "en",
        messages,
        namespace,
        onError: (error) => {
          throw error;
        },
      }),
    useFormatter: () =>
      actual.createFormatter({ locale: "en", timeZone: "Asia/Dubai" }),
  };
});

vi.mock("next-intl/server", async () => {
  const { createTranslator } =
    await vi.importActual<typeof import("next-intl")>("next-intl");
  const messages = {
    common: (await import("../../messages/en/common.json")).default,
    public: (await import("../../messages/en/public.json")).default,
    portal: (await import("../../messages/en/portal.json")).default,
    crm: (await import("../../messages/en/crm.json")).default,
  };
  return {
    getLocale: async () => "en",
    getMessages: async () => messages,
    setRequestLocale: () => {},
    getTranslations: async (
      input?:
        | "common"
        | "public"
        | "portal"
        | "crm"
        | { namespace?: "common" | "public" | "portal" | "crm" },
    ) =>
      createTranslator({
        locale: "en",
        messages,
        namespace: typeof input === "string" ? input : input?.namespace,
        onError: (error) => {
          throw error;
        },
      }),
  };
});

vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    refresh: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    prefetch: vi.fn(),
  }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("@/i18n/navigation", async () => {
  const link = await import("next/link");
  const navigation = await import("next/navigation");
  return {
    Link: link.default,
    useRouter: () => navigation.useRouter(),
    usePathname: () =>
      typeof navigation.usePathname === "function"
        ? navigation.usePathname()
        : "/",
    redirect: (input: string | { href: string }) =>
      navigation.redirect(typeof input === "string" ? input : input.href),
    getPathname: ({ href }: { href: string | { pathname: string } }) =>
      typeof href === "string" ? href : href.pathname,
  };
});
