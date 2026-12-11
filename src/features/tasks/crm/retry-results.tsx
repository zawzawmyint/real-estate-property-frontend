"use client";
import { useCrmCopy } from "@/i18n/crm-copy";

import { useRouter } from "@/i18n/navigation";
import { useTransition } from "react";
import { Button } from "@/components/ui/button";
export function RetryTasks() {
  const copy = useCrmCopy();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <Button
      variant="outline"
      disabled={pending}
      onClick={() => startTransition(() => router.refresh())}
    >
      {pending ? copy("Loading…") : copy("Retry tasks")}
    </Button>
  );
}
