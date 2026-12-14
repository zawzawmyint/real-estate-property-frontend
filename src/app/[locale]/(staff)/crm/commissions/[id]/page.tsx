import { CommissionDetailPage } from "@/features/deal-commissions/detail-page";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <CommissionDetailPage id={id} />;
}
