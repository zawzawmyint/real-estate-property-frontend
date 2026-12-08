"use client";
import { AccountFrame } from "@/features/client-portal/account-frame";
import { Button } from "@/components/ui/button";
export default function PortalError({ retry }: { retry: () => void }) {
  return (
    <AccountFrame
      title="Account unavailable"
      description="We couldn’t load your account. Please try again."
    >
      <Button onClick={retry}>Try again</Button>
    </AccountFrame>
  );
}
