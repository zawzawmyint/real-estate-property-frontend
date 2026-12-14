import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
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
  const t = await getTranslations("portal.save");
  if (state.kind === "disabled") return null;
  if (state.kind === "guest")
    return (
      <Link
        className={buttonVariants({ variant: "outline", size: "sm" })}
        href={
          "/portal/login?returnTo=" + encodeURIComponent("/properties/" + id)
        }
      >
        {t("save")}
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
