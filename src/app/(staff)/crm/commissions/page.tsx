import { CommissionListPage } from "@/features/deal-commissions/list-page";
import type { CommissionSearch } from "@/features/deal-commissions/filters";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<CommissionSearch>;
}) {
  return <CommissionListPage search={await searchParams} />;
}
