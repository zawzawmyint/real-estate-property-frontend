"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useClientReady } from "@/lib/use-client-ready";

export function RetryCommissionRead() {
  const router = useRouter();
  const ready = useClientReady();
  const [pending, startTransition] = useTransition();

  return (
    <Button
      type="button"
      variant="outline"
      disabled={!ready || pending}
      onClick={() => startTransition(() => router.refresh())}
    >
      {pending ? "Reloading…" : "Retry"}
    </Button>
  );
}
