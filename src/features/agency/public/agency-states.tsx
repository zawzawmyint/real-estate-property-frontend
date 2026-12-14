import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { AgencyRetry } from "./agency-retry";
import { ContactIntroduction } from "./contact-introduction";

export function AgencyUnavailable({ profile = false }: { profile?: boolean }) {
  const t = useTranslations("public.agencyStates");
  return (
    <Alert className="rounded-xl border-border bg-card p-6 sm:p-8">
      <AlertDescription>
        <p className="font-medium text-foreground">
          {profile ? t("profile") : t("unavailable")}
        </p>
        <p>
          {t.rich("sendHelp", {
            link: (chunks) => <Link href="/contact">{chunks}</Link>,
          })}
        </p>
        <AgencyRetry />
      </AlertDescription>
    </Alert>
  );
}

export function DemoDisclosure() {
  const t = useTranslations("public.agencyStates");
  return (
    <p className="text-sm leading-6 text-muted-foreground">
      <span className="font-medium text-primary">{t("demo")}</span>{" "}
      {t("demoHelp")}
    </p>
  );
}

export function AgentDirectoryLoading() {
  const t = useTranslations("public.agencyStates");
  return (
    <div role="status" aria-label={t("loadingAgents")}>
      <span className="sr-only">{t("loadingAgentsStatus")}</span>
      <Skeleton aria-hidden="true" className="mb-6 h-12 w-full" />
      <div
        aria-hidden="true"
        className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6"
      >
        {[0, 1, 2].map((key) => (
          <div
            key={key}
            className="overflow-hidden rounded-lg border border-border bg-card"
          >
            <Skeleton className="aspect-[7/6] rounded-none" />
            <div className="space-y-4 p-5 sm:p-6">
              <Skeleton className="h-7 w-2/3" />
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-7 w-3/4" />
              <Skeleton className="h-6 w-full" />
              <Skeleton className="h-11 w-full" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function EnquiryFieldsLoading() {
  return (
    <div aria-hidden="true" className="space-y-6">
      <div className="grid gap-5 sm:grid-cols-2">
        {[0, 1, 2, 3].map((key) => (
          <div key={key} className="space-y-2">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-12" />
          </div>
        ))}
      </div>
      <Skeleton className="h-4 w-3/4" />
      <div className="space-y-2">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-16" />
      </div>
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-11 w-full" />
    </div>
  );
}

export function ContactLoading({
  presentation = "contact",
}: {
  presentation?: "contact" | "directory";
}) {
  const t = useTranslations("public.agencyStates");
  if (presentation === "contact") {
    return (
      <div
        role="status"
        aria-label={t("loadingContact")}
        className="agency-contact-layout"
      >
        <span className="sr-only">{t("loadingContactStatus")}</span>
        <ContactIntroduction />
        <div className="agency-contact-form">
          <div aria-hidden="true" className="mb-9 flex min-h-11 items-center">
            <Skeleton className="h-4 w-28" />
          </div>
          <Skeleton aria-hidden="true" className="mb-6 h-12 w-full" />
          <h2 id="agency-inquiry-heading" className="display-heading">
            {t("enquire")}
          </h2>
          <Skeleton aria-hidden="true" className="mb-8 mt-4 h-7 w-full" />
          <EnquiryFieldsLoading />
        </div>
        <div className="agency-contact-media" aria-hidden="true">
          <Skeleton className="agency-contact-illustration bg-white/10" />
          <Skeleton className="mt-2 h-4 w-28 bg-white/10" />
          <Skeleton className="mt-6 h-11 w-48 bg-white/10" />
        </div>
      </div>
    );
  }
  return (
    <div
      role="status"
      aria-label={t("loadingContact")}
      className="grid gap-7 rounded-xl border border-border p-5 sm:p-7 lg:grid-cols-[minmax(0,3fr)_minmax(0,7fr)]"
    >
      <span className="sr-only">{t("loadingContactStatus")}</span>
      <div aria-hidden="true" className="space-y-5">
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-14 w-full" />
      </div>
      <EnquiryFieldsLoading />
    </div>
  );
}
