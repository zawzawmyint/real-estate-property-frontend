import { AccountFrame } from "@/features/client-portal/account-frame";
import { AuthForm } from "@/features/client-portal/auth-form";
import { safePortalReturn } from "@/features/client-portal/input";
export const metadata = { title: "Client sign in" };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ returnTo?: string | string[] }>;
}) {
  const returnTo = safePortalReturn((await searchParams).returnTo);
  return (
    <AccountFrame
      title="Client sign in"
      description="Access your saved properties and viewings."
    >
      <AuthForm mode="login" returnTo={returnTo} />
    </AccountFrame>
  );
}
