import { getTranslations } from "next-intl/server";
import { getLocale } from "next-intl/server";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AgencyInquiryCard } from "@/features/leads/public/agency-inquiry-card";
import { getPublicAgency } from "../data/queries";
import { AgencyRetry } from "./agency-retry";

export async function DirectoryEnquiry() {
  const t = await getTranslations("public.directoryEnquiry");
  const agency = await getPublicAgency(await getLocale()).catch(() => null);

  return (
    <div key="directory-enquiry-layout">
      <div key="directory-context" className="mb-5 empty:hidden">
        {agency === null ? (
          <Alert>
            <AlertDescription>
              {t("unavailable")}
              <div>
                <AgencyRetry />
              </div>
            </AlertDescription>
          </Alert>
        ) : agency.isDemo ? (
          <p className="text-sm leading-6 text-muted-foreground">
            <span className="font-medium text-primary">{t("demo")}</span>{" "}
            {t("sample")}
          </p>
        ) : null}
      </div>
      <AgencyInquiryCard
        key="directory-agency-inquiry"
        presentation="directory"
        isDemo={agency?.isDemo ?? null}
        showDemoNotice={false}
      />
    </div>
  );
}
