import { getCrmCopy } from "@/i18n/crm-copy-server";
import { Link } from "@/i18n/navigation";
import type { Metadata } from "next";
import { requireStaffSession } from "@/lib/auth/server";
import { PageHeader } from "@/components/layout/page-header";
import { LeadImport } from "@/features/leads/crm/lead-import";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { buttonVariants } from "@/components/ui/button-variants";

export async function generateMetadata(): Promise<Metadata> {
  const copy = await getCrmCopy();
  return {
    title: copy("Import leads · Agency workspace"),
    robots: { index: false, follow: false },
  };
}

export default async function LeadImportPage() {
  const copy = await getCrmCopy();
  const staff = await requireStaffSession();
  return (
    <main id="main-content" className="min-w-0 flex-1 px-4 py-6 sm:px-8">
      <PageHeader
        title={copy("Import leads")}
        description={copy(
          "Create new leads from a CSV. Every lead starts New and unassigned, with no property linked. Phone matches are flagged for review before import.",
        )}
      />
      {staff.role === "agent" ? (
        <Alert variant="destructive">
          <AlertDescription>
            {copy("You do not have permission to import leads.")}{" "}
            <Link href="/crm/leads" className="underline">
              {copy("Return to leads")}
            </Link>
          </AlertDescription>
        </Alert>
      ) : (
        <div className="space-y-6">
          <div className="space-y-3">
            <a
              download
              href="/api/v1/staff/leads/imports/template"
              className={buttonVariants({ variant: "outline" })}
            >
              {copy("Download CSV template")}
            </a>
            <p className="max-w-3xl text-sm text-muted-foreground">
              {copy(
                "Use the template, not an export report. Each row needs a name, purpose (sale or rent), source (call or walk_in), and a phone number or email address. Budgets are optional plain decimal AED amounts, without commas or currency symbols. Import phone columns as text in your spreadsheet to preserve leading zeroes. Every row must be valid; nothing is saved until you confirm. Use UAE local numbers or include an international country code starting with + or 00. Matching phone numbers require acknowledgement; every valid row still creates a separate new lead.",
              )}
            </p>
          </div>
          <LeadImport staffId={staff.id} />
        </div>
      )}
    </main>
  );
}
