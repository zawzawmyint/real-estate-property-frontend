import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { portalAvailability } from "@/features/client-portal/server";
import { AccountFrame } from "@/features/client-portal/account-frame";
import { RefreshView } from "@/features/client-portal/account-nav";
export const metadata: Metadata = {
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};
export default async function PortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const available = await portalAvailability();
  if (available === false) notFound();
  if (available === null)
    return (
      <AccountFrame
        title="Client portal unavailable"
        description="Please refresh to try again."
      >
        <RefreshView />
      </AccountFrame>
    );
  return children;
}
