"use client";
import { useTranslations } from "next-intl";
import { useLocaleNavigationGuard } from "@/i18n/locale-navigation-guard";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "@/i18n/navigation";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { useClientReady } from "@/lib/use-client-ready";
import { changeSave } from "./actions";
import { readSaveState } from "./reconcile";
import { safePortalReturn } from "./input";

export function SaveButton({
  id,
  initialSaved,
  clientId,
  returnTo = "/properties/" + id,
}: {
  id: string;
  initialSaved: boolean | null;
  clientId: string;
  returnTo?: string;
}) {
  const router = useRouter();
  const t = useTranslations("portal.save");
  const ready = useClientReady();
  const [saved, setSaved] = useState(initialSaved);
  const [message, setMessage] = useState("");
  const [unresolved, setUnresolved] = useState(false);
  const [expired, setExpired] = useState(false);
  const [accountChanged, setAccountChanged] = useState(false);
  const [pending, startTransition] = useTransition();
  const guard = useRef(false);
  useLocaleNavigationGuard({ pending, uncertain: unresolved });
  async function reconcile(uncertainWrite: boolean) {
    const latest = await readSaveState(id, clientId).catch(() => null);
    setSaved(latest);
    setUnresolved(latest === null && uncertainWrite);
    setMessage(
      latest === null
        ? t("readFailed")
        : latest
          ? t("savedState")
          : t("unsavedState"),
    );
    if (latest !== null) startTransition(() => router.refresh());
  }
  function submit() {
    if (guard.current || !ready) return;
    guard.current = true;
    startTransition(async () => {
      try {
        if (saved === null) {
          await reconcile(unresolved);
          return;
        }
        const next = !saved;
        const result = await changeSave(id, next, clientId);
        if (result.ok) {
          setSaved(next);
          setMessage(next ? t("saved") : t("removed"));
          startTransition(() => router.refresh());
        } else if (result.code === "ACCOUNT_CHANGED") {
          setAccountChanged(true);
          setMessage(t("accountChanged"));
        } else if (result.uncertain) {
          await reconcile(true);
        } else if (
          result.code === "UNAUTHENTICATED" ||
          result.code === "UNAUTHORIZED"
        ) {
          setExpired(true);
          setMessage(t("expired"));
        } else
          setMessage(
            result.code === "SAVED_PROPERTY_LIMIT" ? t("limit") : t("failed"),
          );
      } catch {
        await reconcile(true);
      } finally {
        guard.current = false;
      }
    });
  }
  return (
    <div className="space-y-1">
      {expired ? (
        <Link
          className="font-medium text-primary underline"
          href={
            "/portal/login?returnTo=" +
            encodeURIComponent(safePortalReturn(returnTo))
          }
        >
          {t("signIn")}
        </Link>
      ) : accountChanged ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => startTransition(() => router.refresh())}
          disabled={pending}
        >
          {t("refresh")}
        </Button>
      ) : (
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={pending || !ready}
          aria-busy={pending}
          aria-pressed={saved ?? undefined}
          onClick={submit}
        >
          {pending
            ? t("checking")
            : saved === null
              ? t("check")
              : saved
                ? t("remove")
                : t("save")}
        </Button>
      )}
      <p role="status" className="text-xs text-muted-foreground">
        {message}
      </p>
    </div>
  );
}
