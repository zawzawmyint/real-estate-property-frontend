"use client";
import { useRef, useState, useTransition } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/components/ui/button-variants";
import { Icon } from "@/components/ui/icon";
import { portalAuth } from "./native-client";
import { useClientReady } from "@/lib/use-client-ready";

export function AccountNav() {
  const pathname = usePathname();
  const router = useRouter();
  const ready = useClientReady();
  const guard = useRef(false);
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState("");
  function signOut() {
    if (guard.current) return;
    guard.current = true;
    startTransition(async () => {
      try {
        const result = await portalAuth.signOut();
        if (result.error) throw new Error();
        startTransition(() => {
          router.replace("/portal/login");
          router.refresh();
        });
      } catch {
        setMessage("We couldn’t confirm sign out. Refresh and try again.");
      } finally {
        guard.current = false;
      }
    });
  }
  return (
    <>
      <nav
        aria-label="Client account"
        className="mb-6 flex flex-wrap items-center gap-1 border-b border-border pb-3"
      >
        {(
          [
            ["/portal/saved-properties", "Saved properties", "properties"],
            ["/portal/viewings", "My viewings", "calendar"],
          ] as const
        ).map(([href, label, icon]) => (
          <Link
            key={href}
            href={href}
            aria-current={href === pathname ? "page" : undefined}
            className={buttonVariants({
              variant: href === pathname ? "default" : "ghost",
              size: "sm",
              className: "gap-2",
            })}
          >
            <Icon name={icon} />
            {label}
          </Link>
        ))}
        <Button
          className="ms-auto gap-2"
          type="button"
          variant="ghost"
          size="sm"
          onClick={signOut}
          disabled={!ready || pending}
        >
          <Icon name="logout" />
          {pending ? "Signing out…" : "Sign out"}
        </Button>
      </nav>
      {message && (
        <p role="alert" className="mb-4 text-sm">
          {message}
        </p>
      )}
    </>
  );
}
export function RefreshView() {
  const router = useRouter();
  const ready = useClientReady();
  const [pending, startTransition] = useTransition();
  return (
    <Button
      type="button"
      size="sm"
      variant="outline"
      className="gap-2"
      disabled={pending || !ready}
      aria-busy={pending}
      onClick={() => startTransition(() => router.refresh())}
    >
      <Icon name="retry" />
      {pending ? "Refreshing…" : "Refresh"}
    </Button>
  );
}
