import { AccountFrame } from "@/features/client-portal/account-frame";
import { AuthForm } from "@/features/client-portal/auth-form";
import { safePortalReturn } from "@/features/client-portal/input";
export const metadata = { title: "Forgot password?" };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ returnTo?: string | string[] }>;
}) {
  const returnTo = safePortalReturn((await searchParams).returnTo);
  return (
    <AccountFrame
      title="Forgot password?"
      description="Enter your email address to request a reset link."
    >
      <AuthForm mode="forgot-password" returnTo={returnTo} />
    </AccountFrame>
  );
}
