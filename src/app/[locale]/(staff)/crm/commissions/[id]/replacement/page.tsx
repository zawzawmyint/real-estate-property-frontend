import { CommissionTermsPage } from "@/features/deal-commissions/terms-page";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <CommissionTermsPage route={{ kind: "replace", dealId: id }} />;
}
