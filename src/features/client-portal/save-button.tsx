"use client";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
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
  const ready = useClientReady();
  const [saved, setSaved] = useState(initialSaved);
  const [message, setMessage] = useState("");
  const [expired, setExpired] = useState(false);
  const [accountChanged, setAccountChanged] = useState(false);
  const [pending, startTransition] = useTransition();
  const guard = useRef(false);
  async function reconcile() {
    const latest = await readSaveState(id, clientId).catch(() => null);
    setSaved(latest);
    setMessage(
      latest === null
        ? "We couldn’t check this saved property."
        : latest
          ? "This property is saved."
          : "This property is not saved.",
    );
    if (latest !== null) startTransition(() => router.refresh());
  }
  function submit() {
    if (guard.current || !ready) return;
    guard.current = true;
    startTransition(async () => {
      try {
        if (saved === null) {
          await reconcile();
          return;
        }
        const next = !saved;
        const result = await changeSave(id, next, clientId);
        if (result.ok) {
          setSaved(next);
          setMessage(next ? "Property saved." : "Property removed.");
          startTransition(() => router.refresh());
        } else if (result.code === "ACCOUNT_CHANGED") {
          setAccountChanged(true);
          setMessage(
            "Your account changed. Refresh before updating saved properties.",
          );
        } else if (result.uncertain) {
          await reconcile();
        } else if (
          result.code === "UNAUTHENTICATED" ||
          result.code === "UNAUTHORIZED"
        ) {
          setExpired(true);
          setMessage("Your session expired.");
        } else
          setMessage(
            result.code === "SAVED_PROPERTY_LIMIT"
              ? "You have 200 saved properties. Remove one to save another."
              : "We couldn’t update this property. Refresh and try again.",
          );
      } catch {
        await reconcile();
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
          Sign in again
        </Link>
      ) : accountChanged ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => startTransition(() => router.refresh())}
          disabled={pending}
        >
          Refresh saved status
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
            ? "Checking…"
            : saved === null
              ? "Check saved status"
              : saved
                ? "Remove from saved"
                : "Save property"}
        </Button>
      )}
      <p role="status" className="text-xs text-muted-foreground">
        {message}
      </p>
    </div>
  );
}
