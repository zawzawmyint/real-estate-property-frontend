import { AccountFrame } from "@/features/client-portal/account-frame";
import { AuthForm } from "@/features/client-portal/auth-form";
import { safePortalReturn } from "@/features/client-portal/input";
export const metadata = { title: "Create an account" };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ returnTo?: string | string[] }>;
}) {
  const returnTo = safePortalReturn((await searchParams).returnTo);
  return (
    <AccountFrame
      title="Create an account"
      description="Save homes and see the viewings your agent arranges."
    >
      <AuthForm mode="register" returnTo={returnTo} />
    </AccountFrame>
  );
}
