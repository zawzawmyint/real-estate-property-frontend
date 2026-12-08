"use client";
import { use, useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { LeadSection } from "@/features/leads/crm/lead-form-fields";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useClientReady } from "@/lib/use-client-ready";
import { changeLeadConnection } from "./actions";
import { readLeadConnection } from "./reconcile";
import type { LinkStatus, StaffOperation } from "./types";

type ConnectionProps = {
  id: string;
  email: string | null;
  version: number;
  manager: boolean;
  serverVersion: number;
};
type StatusRead = Promise<LinkStatus | null | false>;
export function LeadConnection({
  status,
  ...props
}: ConnectionProps & { status: StatusRead }) {
  const initial = use(status);
  if (initial === false) return null;
  return <ConnectionPanel initial={initial} source={status} {...props} />;
}
function ConnectionPanel({
  id,
  email,
  version,
  manager,
  initial,
  source,
  serverVersion,
}: ConnectionProps & { initial: LinkStatus | null; source: StatusRead }) {
  const ready = useClientReady();
  const guard = useRef(false);
  const [local, setLocal] = useState<{
    source: StatusRead;
    value: LinkStatus | null;
  }>();
  const state =
    local?.source === source
      ? local.value
      : version === serverVersion
        ? initial
        : undefined;
  const [confirm, setConfirm] = useState(false);
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState("");
  const [needsReload, setNeedsReload] = useState(false);
  useEffect(() => {
    if (version === serverVersion) return;
    let active = true;
    // Lead mutations invalidate invitations before the next server render.
    void readLeadConnection(id)
      .catch(() => null)
      .then((value) => {
        if (active) setLocal({ source, value });
      });
    return () => {
      active = false;
    };
  }, [id, source, version, serverVersion]);
  function act(operation?: StaffOperation) {
    if (!ready || guard.current) return;
    guard.current = true;
    startTransition(async () => {
      setMessage("");
      try {
        if (operation) {
          const result = await changeLeadConnection(id, operation);
          if (result.ok) {
            setMessage(
              operation.kind === "invite"
                ? "Invitation submitted for delivery."
                : operation.kind === "revoke"
                  ? "Invitation revoked."
                  : "Client account unlinked.",
            );
          } else if (result.code === "LEAD_CHANGED") {
            setNeedsReload(true);
            setMessage(
              "The lead changed. Reload the lead before sending another invitation.",
            );
          } else if (result.code === "RATE_LIMITED") {
            setMessage(
              "Too many invitations were requested. Wait before sending another.",
            );
          } else {
            setMessage(
              result.uncertain
                ? "We couldn’t confirm the change. Check the latest connection status below."
                : "The change could not be completed. Check the current status and your access.",
            );
          }
        }
        setLocal({ source, value: await readLeadConnection(id) });
      } catch {
        setMessage(
          "We couldn’t confirm the change. Check the latest connection status before trying again.",
        );
        setLocal({
          source,
          value: await readLeadConnection(id).catch(() => null),
        });
      } finally {
        setConfirm(false);
        guard.current = false;
      }
    });
  }
  const disabled = !ready || pending;
  return (
    <LeadSection title="Client portal">
      {state === undefined ? (
        <p role="status" className="text-sm">
          Checking connection…
        </p>
      ) : state === null ? (
        <Alert>
          <AlertDescription>
            Connection status is unavailable.{" "}
            <Button variant="outline" disabled={disabled} onClick={() => act()}>
              Check status
            </Button>
          </AlertDescription>
        </Alert>
      ) : state.linked ? (
        <div className="space-y-3">
          <p className="text-sm">Client account connected.</p>
          {manager &&
            (confirm ? (
              <div className="space-y-2">
                <p className="text-sm">
                  Unlink this account? The client will lose access to this
                  lead’s viewings.
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    disabled={disabled}
                    onClick={() => act({ kind: "unlink" })}
                  >
                    Confirm unlink
                  </Button>
                  <Button
                    variant="outline"
                    disabled={disabled}
                    onClick={() => setConfirm(false)}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <Button
                variant="outline"
                disabled={disabled}
                onClick={() => setConfirm(true)}
              >
                Unlink account
              </Button>
            ))}
        </div>
      ) : (
        <div className="space-y-3 text-sm">
          {state.pendingInvitation && (
            <p>
              {state.pendingInvitation.valid
                ? "Invitation pending"
                : "Invitation expired or outdated"}{" "}
              · Expires{" "}
              {new Intl.DateTimeFormat("en-GB", {
                dateStyle: "medium",
                timeZone: "Asia/Dubai",
              }).format(new Date(state.pendingInvitation.expiresAt))}
            </p>
          )}
          {email ? (
            <p className="break-words">
              Send a connection invitation to {email}.
            </p>
          ) : (
            <p>
              An email address is required.{" "}
              <Link
                className="font-medium text-primary underline"
                href={"/crm/leads/" + id + "/edit"}
              >
                Add client email
              </Link>
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            {email && (
              <Button
                disabled={disabled || needsReload}
                onClick={() =>
                  act({ kind: "invite", expectedVersion: version })
                }
              >
                {state.pendingInvitation
                  ? "Resend invitation"
                  : "Invite to client portal"}
              </Button>
            )}
            {state.pendingInvitation && (
              <Button
                variant="outline"
                disabled={disabled}
                onClick={() =>
                  act({
                    kind: "revoke",
                    invitationId: state.pendingInvitation!.id,
                  })
                }
              >
                Revoke invitation
              </Button>
            )}
          </div>
        </div>
      )}
      {needsReload && (
        <Button
          variant="outline"
          disabled={disabled}
          onClick={() => window.location.reload()}
        >
          Reload lead
        </Button>
      )}
      <p role="status" className="text-sm text-muted-foreground">
        {pending ? "Checking connection…" : message}
      </p>
    </LeadSection>
  );
}
