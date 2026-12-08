import Link from "next/link";
import { Suspense } from "react";
import { buttonVariants } from "@/components/ui/button-variants";
import { publicSaveState } from "./server";
import { SaveButton } from "./save-button";
export function publicSaveControl(id: string) {
  return (
    <Suspense fallback={null}>
      <PublicSave id={id} />
    </Suspense>
  );
}
async function PublicSave({ id }: { id: string }) {
  const state = await publicSaveState();
  if (state.kind === "disabled") return null;
  if (state.kind === "guest")
    return (
      <Link
        className={buttonVariants({ variant: "outline", size: "sm" })}
        href={
          "/portal/login?returnTo=" + encodeURIComponent("/properties/" + id)
        }
      >
        Save property
      </Link>
    );
  const saved = state.kind === "client" ? state.ids.has(id) : null;
  if (!state.clientId) return null;
  return (
    <SaveButton
      key={id + state.clientId + String(saved)}
      id={id}
      clientId={state.clientId}
      initialSaved={saved}
    />
  );
}
