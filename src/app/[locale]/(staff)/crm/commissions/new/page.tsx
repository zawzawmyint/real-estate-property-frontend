import { CommissionTermsPage } from "@/features/deal-commissions/terms-page";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ leadId?: string | string[] }>;
}) {
  const { leadId } = await searchParams;
  return <CommissionTermsPage route={{ kind: "create", leadId }} />;
}
