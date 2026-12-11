"use client";
import { leadErrorMessage } from "../data/error-message";
import { useCrmCopy } from "@/i18n/crm-copy";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "@/i18n/navigation";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { SubmitButton } from "@/components/ui/submit-button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useLocaleNavigationGuard } from "@/i18n/locale-navigation-guard";
import { useClientReady } from "@/lib/use-client-ready";
import { assignLead } from "../data/actions";
import { getLead } from "../data/queries";
import { LeadApiError } from "../data/request";
import type { LeadDetail, LeadSummary } from "../data/types";
import { SearchPicker } from "./search-picker";
import { assigneeLabel } from "./lead-presentation";

export function AssignmentDialog({
  lead,
  onSaved,
  coordination,
}: {
  lead: LeadSummary;
  onSaved?: (lead: LeadDetail, message: string) => void | Promise<void>;
  coordination?: {
    blocked: boolean;
    acquire: () => boolean;
    release: () => void;
    reconcile: () => Promise<LeadDetail | null>;
    onAccessError: (error: unknown) => boolean;
  };
}) {
  const copy = useCrmCopy();
  const ready = useClientReady();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState(lead);
  const [selected, setSelected] = useState(lead.assignedAgent?.id || "");
  const [selectionName, setSelectionName] = useState(
    lead.assignedAgent?.name || "",
  );
  const [error, setError] = useState("");
  const [mustReload, setMustReload] = useState(false);
  const [pending, startTransition] = useTransition();
  const guard = useRef(false);
  useLocaleNavigationGuard({
    dirty: open && selected !== (current.assignedAgent?.id || ""),
    pending,
    uncertain: mustReload,
  });
  function changeOpen(next: boolean) {
    if (pending || (next && coordination?.blocked)) return;
    setOpen(next);
    if (next) {
      setCurrent(lead);
      setSelected(lead.assignedAgent?.id || "");
      setSelectionName(lead.assignedAgent?.name || "");
      setError("");
    }
  }
  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogTrigger
        render={
          <Button
            type="button"
            variant="outline"
            disabled={!ready || coordination?.blocked}
          />
        }
      >
        {lead.assignedAgent ? copy("Reassign agent") : copy("Assign agent")}
      </DialogTrigger>
      <DialogContent
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto p-6 sm:max-w-[480px]"
        showCloseButton={!pending}
      >
        <DialogHeader>
          <DialogTitle>
            {current.assignedAgent
              ? copy("Reassign agent")
              : copy("Assign agent")}
          </DialogTitle>
          <DialogDescription>
            {copy(
              "Choose an active agent to follow up, or move this lead to Unassigned.",
            )}
          </DialogDescription>
        </DialogHeader>
        <div className="rounded-lg bg-muted p-4">
          <p className="font-semibold break-words">{current.name}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {copy("Current:")}
            {assigneeLabel(current, copy)}
          </p>
        </div>
        <form
          className="space-y-5"
          onSubmit={(event) => {
            event.preventDefault();
            if (
              guard.current ||
              pending ||
              mustReload ||
              coordination?.blocked ||
              selected === (current.assignedAgent?.id || "")
            )
              return;
            if (coordination && !coordination.acquire()) return;
            guard.current = true;
            setError("");
            startTransition(async () => {
              try {
                const result = await assignLead(current.id, {
                  expectedVersion: current.version,
                  assignedAgentId: selected || null,
                });
                if (!result.ok) {
                  if (
                    coordination?.onAccessError(
                      new LeadApiError(
                        result.error.status || 0,
                        result.error.code,
                        result.error.message,
                      ),
                    )
                  )
                    return;
                  if (result.error.status === 409 || result.error.uncertain) {
                    const fresh = coordination
                      ? await coordination.reconcile()
                      : await getLead(current.id);
                    if (!fresh) {
                      setMustReload(true);
                      return;
                    }
                    setCurrent(fresh);
                    setError(
                      copy(
                        "This lead changed. Review the current assignment and explicitly save again.",
                      ),
                    );
                  } else setError(leadErrorMessage(copy, result.error));
                  return;
                }
                const message = selected
                  ? copy("Lead assigned to {v0}", { v0: String(selectionName) })
                  : copy("Lead moved to Unassigned");
                await onSaved?.(result.data, message);
                setOpen(false);
                startTransition(() => router.refresh());
              } catch (error) {
                if (coordination?.onAccessError(error)) return;
                if (coordination) await coordination.reconcile();
                setMustReload(true);
                setError(
                  copy(
                    "The assignment could not be confirmed. Reload the latest assignment before trying again.",
                  ),
                );
              } finally {
                guard.current = false;
                coordination?.release();
              }
            });
          }}
        >
          <SearchPicker
            kind="agent"
            value={selected}
            currentLabel={selectionName}
            disabled={pending || coordination?.blocked}
            onChange={(value, option) => {
              setSelected(value);
              setSelectionName(option?.name || "");
            }}
          />
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          <DialogFooter className="-mx-6 -mb-6 p-6">
            {mustReload && (
              <Button
                type="button"
                variant="outline"
                disabled={pending}
                onClick={() =>
                  startTransition(async () => {
                    try {
                      const fresh = coordination
                        ? await coordination.reconcile()
                        : await getLead(current.id);
                      if (!fresh) return;
                      setCurrent(fresh);
                      setMustReload(false);
                      setError(
                        copy(
                          "Latest assignment loaded. Review and explicitly save your selection again.",
                        ),
                      );
                    } catch {
                      setError(
                        copy(
                          "The latest assignment is unavailable. Try reloading again before saving.",
                        ),
                      );
                    }
                  })
                }
              >
                {copy("Reload latest assignment")}
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              onClick={() => setOpen(false)}
            >
              {copy("Cancel")}
            </Button>
            <SubmitButton
              pending={pending}
              label={
                current.assignedAgent
                  ? copy("Save assignment")
                  : copy("Assign agent")
              }
              pendingLabel={copy("Saving assignment…")}
              disabled={
                coordination?.blocked ||
                mustReload ||
                selected === (current.assignedAgent?.id || "")
              }
            />
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
