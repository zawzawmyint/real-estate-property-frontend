"use client";
import { useCrmCopy } from "@/i18n/crm-copy";

import { useTransition } from "react";
import { useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { useClientReady } from "@/lib/use-client-ready";

export function RetryCommissionRead() {
  const copy = useCrmCopy();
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
      {pending ? copy("Reloading…") : copy("Retry")}
    </Button>
  );
}
