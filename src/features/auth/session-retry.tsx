"use client";
import { useCrmCopy } from "@/i18n/crm-copy";

import { useTransition } from "react";
import { useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Icon } from "@/components/ui/icon";

export function SessionRetry({ compact = false }: { compact?: boolean }) {
  const copy = useCrmCopy();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <div className="space-y-2 text-sm" role="alert">
      <p className={compact ? "sr-only" : undefined}>
        {copy("Session verification is unavailable.")}
      </p>
      <Button
        variant="outline"
        size={compact ? "icon" : "sm"}
        disabled={pending}
        aria-label={copy("Retry session check")}
        title={copy("Retry session check")}
        aria-busy={pending}
        onClick={() => startTransition(() => router.refresh())}
      >
        {pending ? (
          <Spinner className="size-5" />
        ) : compact ? (
          <Icon name="retry" />
        ) : (
          copy("Retry session check")
        )}
      </Button>
    </div>
  );
}
