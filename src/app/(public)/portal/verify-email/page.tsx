import { AccountFrame } from "@/features/client-portal/account-frame";
import { SecurityLink } from "@/features/client-portal/security-link";
export const metadata = { title: "Verify your email" };
export default function Page() {
  return (
    <AccountFrame title="Verify your email">
      <SecurityLink mode="verify-email" />
    </AccountFrame>
  );
}
