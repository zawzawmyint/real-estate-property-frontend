import { AccountFrame } from "@/features/client-portal/account-frame";
import { SecurityLink } from "@/features/client-portal/security-link";
import { getClientSession } from "@/features/client-portal/server";
export const metadata = { title: "Connect your account" };
export default async function Page() {
  const client = await getClientSession();
  return (
    <AccountFrame title="Connect your account">
      <SecurityLink mode="invitation" clientEmail={client?.email} />
    </AccountFrame>
  );
}
