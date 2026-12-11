import { useCrmCopy } from "@/i18n/crm-copy";
import { LoadingState } from "@/components/ui/loading-state";

export default function Loading() {
  const copy = useCrmCopy();
  return (
    <main id="main-content" className="min-h-dvh w-full px-6 py-16">
      <LoadingState label={copy("Loading your workspace…")} />
    </main>
  );
}
