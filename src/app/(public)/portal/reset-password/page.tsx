import { AccountFrame } from "@/features/client-portal/account-frame";
import { SecurityLink } from "@/features/client-portal/security-link";
export const metadata = { title: "Reset your password" };
export default function Page() {
  return (
    <AccountFrame title="Reset your password">
      <SecurityLink mode="reset-password" />
    </AccountFrame>
  );
}
