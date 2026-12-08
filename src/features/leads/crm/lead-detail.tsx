"use client";
import Link from "next/link";
import {
  Suspense,
  useRef,
  useState,
  useTransition,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Field, FieldLabel, FieldError } from "@/components/ui/field";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { SubmitButton } from "@/components/ui/submit-button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { buttonVariants } from "@/components/ui/button-variants";
import { useClientReady } from "@/lib/use-client-ready";
import { changeStage, changeTemperature, addLeadNote } from "../data/actions";
import { SelectField } from "@/components/forms/fields";
import { getLead, getActivity } from "../data/queries";
import { LeadApiError } from "../data/request";
import type { Activity, LeadDetail as Detail, Page } from "../data/types";
import {
  stageLabels,
  stages,
  temperatureLabels,
  temperatures,
} from "../data/input";
import {
  receiptAfterFailure,
  receiptAfterNoteConflict,
} from "../data/submissions";
import { AssignmentDialog } from "./assignment-dialog";
import { LeadPropertyMatching } from "./lead-property-matching";
import { LeadDuplicatePanel } from "./lead-duplicate-panel";
import {
  LeadDate,
  StageBadge,
  SourceBadge,
  TemperatureBadge,
  AssigneeContext,
  budgetLabel,
} from "./lead-presentation";
import { LeadSection } from "./lead-form-fields";
import { LeadConnection } from "@/features/client-portal/lead-connection";
import type { LinkStatus } from "@/features/client-portal/types";
import { useDirtyForm } from "./use-dirty-form";
import { LeadDealAction } from "@/features/deal-commissions/lead-deal-action";
import type { DealByLead } from "@/features/deal-commissions/types";

const entrySchema = z.object({
  kind: z.enum(["note", "call"]),
  body: z.string().trim().min(1, "Write an entry.").max(5000),
});
type Entry = z.infer<typeof entrySchema>;
function activityTitle(event: Activity) {
  if (event.temperatureChange)
    return `Temperature changed · ${temperatureLabels[event.temperatureChange.from]} → ${temperatureLabels[event.temperatureChange.to]}`;
  if (event.note)
    return event.note.kind === "call" ? "Call logged" : "Note added";
  if (event.assignment)
    return `Assignment changed · ${event.assignment.from?.name || "Unassigned"} → ${event.assignment.to?.name || "Unassigned"}`;
  if (event.stageChange)
    return `Stage changed · ${stageLabels[event.stageChange.from]} → ${stageLabels[event.stageChange.to]}`;
  if (event.changedFields.length) return "Details updated";
  return event.actor ? "Manual lead created" : "Inquiry received";
}

export function LeadDetail({
  initialLead,
  initialActivity,
  manager,
  back,
  saved,
  viewings,
  tasks,
  portalStatus,
  dealLookup,
}: {
  initialLead: Detail;
  initialActivity: Page<Activity>;
  manager: boolean;
  back: string;
  saved: boolean;
  viewings?: ReactNode;
  tasks?: ReactNode;
  portalStatus?: Promise<LinkStatus | null | false>;
  dealLookup?: DealByLead | null;
}) {
  const ready = useClientReady();
  const router = useRouter();
  const [lead, setLead] = useState(initialLead);
  const [activity, setActivity] = useState(initialActivity);
  const [denied, setDenied] = useState(false);
  const [message, setMessage] = useState("");
  const [announcement, setAnnouncement] = useState(saved ? "Lead saved." : "");
  const [selected, setSelected] = useState(initialLead.stage);
  const [confirmStage, setConfirmStage] = useState(false);
  const [transitionPending, startTransition] = useTransition();
  const [assignmentPending, setAssignmentPending] = useState(false);
  const pending = transitionPending || assignmentPending;
  const [operation, setOperation] = useState("");
  const [review, setReview] = useState(false);
  const [noteUncertain, setNoteUncertain] = useState(false);
  const [noteReview, setNoteReview] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreError, setMoreError] = useState("");
  const guard = useRef(false);
  const receipt = useRef<
    { id: string; entry: Entry; version: number } | undefined
  >(undefined);
  const form = useForm<Entry>({
    resolver: zodResolver(entrySchema),
    defaultValues: { kind: "note", body: "" },
  });
  const kind = useWatch({ control: form.control, name: "kind" });
  const temperatureForm = useForm<{ temperature: Detail["temperature"] }>({
    resolver: zodResolver(z.object({ temperature: z.enum(temperatures) })),
    defaultValues: { temperature: initialLead.temperature },
  });
  const temperature = useWatch({
    control: temperatureForm.control,
    name: "temperature",
  });
  useDirtyForm(form.formState.isDirty || temperature !== lead.temperature);
  function handleDenied(error: unknown) {
    if (error instanceof LeadApiError && [403, 404].includes(error.status)) {
      setDenied(true);
      return true;
    }
    if (error instanceof LeadApiError && error.status === 401) {
      setDenied(true);
      startTransition(() => router.replace("/login"));
      return true;
    }
    return false;
  }
  async function reload() {
    try {
      const fresh = await getLead(lead.id);
      const events = await getActivity(lead.id);
      if (temperatureForm.getValues("temperature") === lead.temperature)
        temperatureForm.reset({ temperature: fresh.temperature });
      setLead(fresh);
      setActivity(events);
      setReview(false);
      return fresh;
    } catch (error) {
      if (!handleDenied(error)) {
        setReview(true);
        setMessage(
          "The latest lead could not be loaded. Reload before making another change.",
        );
      }
      return null;
    }
  }
  async function saveStage() {
    if (guard.current || pending || review || noteUncertain) return;
    if ((selected === "won" || selected === "lost") && !confirmStage) {
      setConfirmStage(true);
      return;
    }
    guard.current = true;
    setOperation("stage");
    setMessage("");
    startTransition(async () => {
      try {
        const result = await changeStage(lead.id, {
          expectedVersion: lead.version,
          stage: selected,
        });
        if (!result.ok) {
          if (result.error.status === 401) {
            setDenied(true);
            startTransition(() => router.replace("/login"));
            return;
          }
          if ([403, 404].includes(result.error.status || 0)) {
            setDenied(true);
            return;
          }
          if (result.error.status === 409 || result.error.uncertain) {
            const fresh = await reload();
            setConfirmStage(false);
            if (fresh)
              setMessage(
                "This lead changed. Review its current stage and save your selected stage again.",
              );
            return;
          }
          setMessage(result.error.message);
          return;
        }
        setLead(result.data);
        setSelected(result.data.stage);
        setConfirmStage(false);
        setAnnouncement("Stage saved.");
        await reload();
        startTransition(() => router.refresh());
      } catch {
        await reload();
        setMessage(
          "The stage result could not be confirmed. Review the latest stage before saving again.",
        );
      } finally {
        guard.current = false;
      }
    });
  }
  async function saveTemperature() {
    if (guard.current || pending || review || noteUncertain || !ready) return;
    guard.current = true;
    setOperation("temperature");
    setMessage("");
    startTransition(async () => {
      try {
        const parsed = await temperatureForm.trigger();
        if (!parsed) return;
        const desired = temperatureForm.getValues("temperature");
        const result = await changeTemperature(lead.id, {
          expectedVersion: lead.version,
          temperature: desired,
        });
        if (!result.ok) {
          if (result.error.status === 401) {
            setDenied(true);
            startTransition(() => router.replace("/login"));
            return;
          }
          if ([403, 404].includes(result.error.status || 0)) {
            setDenied(true);
            return;
          }
          if (result.error.status === 409 || result.error.uncertain) {
            const fresh = await reload();
            if (fresh)
              setMessage(
                fresh.temperature === desired
                  ? "The current saved temperature matches your selection. Review the latest activity."
                  : "Review the current saved temperature, then explicitly save your preserved selection again.",
              );
          } else setMessage(result.error.message);
          return;
        }
        setLead(result.data);
        temperatureForm.reset({ temperature: result.data.temperature });
        setAnnouncement("Temperature saved.");
        await reload();
        startTransition(() => router.refresh());
      } catch {
        const fresh = await reload();
        if (fresh)
          setMessage(
            "The temperature result could not be confirmed. Review the current saved temperature before saving again.",
          );
      } finally {
        guard.current = false;
      }
    });
  }
  async function saveEntry(entry: Entry) {
    if (!receipt.current)
      receipt.current = {
        id: crypto.randomUUID(),
        entry,
        version: lead.version,
      };
    const current = receipt.current;
    setOperation("note");
    startTransition(async () => {
      try {
        const result = await addLeadNote(lead.id, {
          submissionId: current.id,
          expectedVersion: current.version,
          ...current.entry,
        });
        if (!result.ok) {
          if (result.error.status === 401) {
            setDenied(true);
            startTransition(() => router.replace("/login"));
            return;
          }
          if ([403, 404].includes(result.error.status || 0)) {
            setDenied(true);
            return;
          }
          if (result.error.status === 409) {
            if (!noteUncertain) receipt.current = undefined;
            const fresh = await reload();
            if (fresh) {
              receipt.current = receiptAfterNoteConflict(
                current,
                noteUncertain,
                fresh.version,
              );
              setNoteReview(true);
              setMessage(
                "This lead changed. Review the latest activity, then explicitly save your preserved entry again.",
              );
            }
            return;
          }
          if (result.error.uncertain) setNoteUncertain(true);
          receipt.current = receiptAfterFailure(
            receipt.current,
            noteUncertain,
            result.error,
          );
          setMessage(result.error.message);
          return;
        }
        setLead((value) => ({ ...value, version: result.data.leadVersion }));
        form.reset({ kind: "note", body: "" });
        receipt.current = undefined;
        setNoteUncertain(false);
        setNoteReview(false);
        setAnnouncement(
          current.entry.kind === "call" ? "Call log saved." : "Note added.",
        );
        await reload();
      } catch {
        setNoteUncertain(true);
        setMessage(
          "The entry could not be confirmed. Explicitly retry with the same submission key to avoid duplicates.",
        );
      } finally {
        guard.current = false;
      }
    });
  }
  if (denied)
    return (
      <main id="main-content" className="min-w-0 flex-1 px-4 py-10 sm:px-8">
        <Alert>
          <AlertDescription>
            This lead is no longer available to your account.{" "}
            <Link href="/crm/leads?view=mine" className="underline">
              My leads
            </Link>
          </AlertDescription>
        </Alert>
      </main>
    );
  return (
    <main id="main-content" className="min-w-0 flex-1 px-4 py-8 sm:px-8">
      <Link
        href={back}
        className="mb-5 inline-flex min-h-11 items-center gap-2 text-sm text-muted-foreground hover:text-primary"
      >
        ← Back to leads
      </Link>
      <header className="mb-8 flex flex-wrap items-start justify-between gap-5">
        <div className="min-w-0">
          <div className="mb-3 flex flex-wrap gap-2">
            <SourceBadge source={lead.source} />
            <StageBadge stage={lead.stage} />
            <TemperatureBadge temperature={lead.temperature} />
          </div>
          <h1 className="text-3xl font-semibold tracking-tight break-words">
            {lead.name}
          </h1>
          <p className="mt-3 text-sm text-muted-foreground">
            Received <LeadDate value={lead.createdAt} />
          </p>
        </div>
        <div className="flex flex-wrap items-start gap-2">
          {manager && dealLookup !== undefined && (
            <LeadDealAction
              key={`${lead.id}:${dealLookup === null ? "unavailable" : (dealLookup.deal?.id ?? "none")}`}
              leadId={lead.id}
              stage={lead.stage}
              initial={dealLookup}
            />
          )}
          <Link
            href={`/crm/leads/${lead.id}/edit`}
            className={buttonVariants({
              variant: "outline",
              className: "min-h-11",
            })}
          >
            Edit details
          </Link>
        </div>
      </header>
      <p role="status" className="sr-only">
        {announcement}
      </p>
      {message && (
        <Alert variant="destructive" className="mb-6">
          <AlertDescription>
            {message}
            {review && (
              <Button
                type="button"
                variant="outline"
                disabled={pending}
                onClick={() => {
                  startTransition(async () => {
                    await reload();
                  });
                }}
              >
                Reload latest lead
              </Button>
            )}
          </AlertDescription>
        </Alert>
      )}
      <div className="grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(17rem,1fr)]">
        <aside className="min-w-0 space-y-6 lg:col-start-2 lg:row-start-1">
          <LeadSection title="Contact details">
            <dl className="space-y-4 text-sm">
              <div>
                <dt className="text-xs text-muted-foreground">Phone</dt>
                <dd className="mt-1 break-all">
                  {lead.phone ? (
                    <a
                      href={`tel:${lead.phone}`}
                      className="inline-flex min-h-11 items-center text-primary underline"
                    >
                      {lead.phone}
                    </a>
                  ) : (
                    "No phone provided"
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Email</dt>
                <dd className="mt-1 break-all">
                  {lead.email ? (
                    <a
                      href={`mailto:${lead.email}`}
                      className="inline-flex min-h-11 items-center text-primary underline"
                    >
                      {lead.email}
                    </a>
                  ) : (
                    "No email provided"
                  )}
                </dd>
              </div>
            </dl>
          </LeadSection>
          {portalStatus !== undefined && (
            <Suspense
              fallback={
                <span role="status" className="sr-only">
                  Loading client connection…
                </span>
              }
            >
              <LeadConnection
                key={lead.id + ":" + lead.version}
                id={lead.id}
                email={lead.email}
                version={lead.version}
                serverVersion={initialLead.version}
                manager={manager}
                status={portalStatus}
              />
            </Suspense>
          )}
          <LeadSection title="Requirements">
            <p className="text-sm">
              {lead.purpose === "rent" ? "Looking to rent" : "Looking to buy"}
            </p>
            <p className="text-sm text-muted-foreground">
              {budgetLabel(lead.budgetFils, lead.purpose)}
            </p>
            <div className="border-t border-border pt-4">
              <h3 className="text-xs font-semibold text-muted-foreground">
                Property
              </h3>
              <p className="mt-2 break-words text-sm">
                {lead.property?.id ? (
                  <Link
                    href={`/crm/properties/${lead.property.id}`}
                    className="text-primary underline"
                  >
                    {lead.property.title}
                  </Link>
                ) : (
                  lead.property?.title || "No property selected"
                )}
              </p>
              {lead.property?.location && (
                <p className="mt-1 text-xs text-muted-foreground">
                  {lead.property.location}
                </p>
              )}
              {lead.property && !lead.property.available && (
                <p className="mt-2 text-xs text-muted-foreground">
                  Unavailable · retained property context
                </p>
              )}
            </div>
            <LeadPropertyMatching
              key={lead.id}
              lead={lead}
              onAccessError={handleDenied}
            />
          </LeadSection>
          <LeadSection
            title="Lead temperature"
            description="Assess interest and readiness independently of the sales stage."
          >
            <form
              noValidate
              className="space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                void saveTemperature();
              }}
            >
              <SelectField
                id="detail-temperature"
                label="Temperature"
                help="Hot: ready soon. Warm: interested with decisions pending. Cold: low current engagement or a distant timeline."
                {...temperatureForm.register("temperature")}
                disabled={!ready || pending || review || noteUncertain}
                error={temperatureForm.formState.errors.temperature?.message}
              >
                {Object.entries(temperatureLabels).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </SelectField>
              <SubmitButton
                pending={pending && operation === "temperature"}
                label="Save temperature"
                pendingLabel="Saving temperature…"
                disabled={
                  !ready ||
                  pending ||
                  review ||
                  noteUncertain ||
                  temperature === lead.temperature
                }
                className="w-full"
              />
            </form>
          </LeadSection>
          <LeadSection title="Lead stage">
            <LeadDuplicatePanel
              key={`${lead.id}:${lead.phone}:${lead.version}`}
              id={lead.id}
              phone={lead.phone}
              count={lead.duplicateCount}
              disabled={!ready || pending}
            />
            <form
              className="space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                void saveStage();
              }}
            >
              <Field>
                <FieldLabel htmlFor="detail-stage">Stage</FieldLabel>
                <NativeSelect
                  id="detail-stage"
                  disabled={!ready || pending || review || noteUncertain}
                  value={selected}
                  onChange={(event) => {
                    setSelected(event.target.value as Detail["stage"]);
                    setConfirmStage(false);
                  }}
                >
                  {stages.map((stage) => (
                    <option key={stage} value={stage}>
                      {stageLabels[stage]}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
              {confirmStage && (
                <Alert>
                  <AlertDescription>
                    Mark this lead as {stageLabels[selected]}?{" "}
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setConfirmStage(false);
                        setSelected(lead.stage);
                      }}
                    >
                      Cancel
                    </Button>
                  </AlertDescription>
                </Alert>
              )}
              <SubmitButton
                className="w-full"
                pending={pending && operation === "stage"}
                label={
                  confirmStage
                    ? `Confirm ${stageLabels[selected]}`
                    : "Save stage"
                }
                pendingLabel="Saving stage…"
                disabled={
                  !ready ||
                  pending ||
                  review ||
                  noteUncertain ||
                  selected === lead.stage
                }
              />
            </form>
          </LeadSection>
          <LeadSection title="Assignment">
            <p className="break-words text-sm">
              <AssigneeContext lead={lead} manager={manager} />
            </p>
            {manager && (
              <AssignmentDialog
                lead={lead}
                coordination={{
                  blocked: transitionPending || review || noteUncertain,
                  acquire: () => {
                    if (guard.current || pending || review || noteUncertain)
                      return false;
                    guard.current = true;
                    setAssignmentPending(true);
                    return true;
                  },
                  release: () => {
                    guard.current = false;
                    setAssignmentPending(false);
                  },
                  reconcile: reload,
                  onAccessError: handleDenied,
                }}
                onSaved={async (updated, text) => {
                  setLead(updated);
                  setAnnouncement(text);
                  await reload();
                  startTransition(() => router.refresh());
                }}
              />
            )}
          </LeadSection>
        </aside>
        <div className="min-w-0 space-y-6 lg:col-start-1 lg:row-start-1">
          <section
            aria-label="Tasks"
            className="min-w-0 rounded-xl border border-border bg-card p-4 sm:p-6"
          >
            <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold">Tasks</h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  Dated follow-ups and their history for this lead.
                </p>
              </div>
              {lead.assignedAgent?.available &&
                !["won", "lost"].includes(lead.stage) && (
                  <Link
                    href={`/crm/tasks/new?leadId=${lead.id}`}
                    className={buttonVariants()}
                  >
                    Add follow-up
                  </Link>
                )}
            </div>
            {(!lead.assignedAgent?.available ||
              ["won", "lost"].includes(lead.stage)) && (
              <p className="mb-5 text-sm text-muted-foreground">
                {!lead.assignedAgent?.available
                  ? "Assign an active Agent before adding a follow-up."
                  : "Won or lost leads cannot receive new follow-ups."}{" "}
                Existing open tasks can still be completed or cancelled.
              </p>
            )}
            {tasks}
          </section>
          <LeadSection
            title="Viewings"
            description="Appointments and history for this lead, one week at a time."
          >
            <div className="mb-5">
              {lead.assignedAgent?.available &&
              !["won", "lost"].includes(lead.stage) ? (
                <Link
                  href={`/crm/viewings/new?leadId=${lead.id}`}
                  className={buttonVariants()}
                >
                  Schedule viewing
                </Link>
              ) : (
                <p className="text-sm text-muted-foreground">
                  {!lead.assignedAgent?.available
                    ? "Assign an active Agent using the Assignment controls before scheduling."
                    : "Won or lost leads cannot be scheduled."}
                </p>
              )}
            </div>
            {viewings}
          </LeadSection>
          {lead.originalMessage && (
            <LeadSection title="Original inquiry">
              <p className="text-sm leading-7 break-words whitespace-pre-wrap">
                {lead.originalMessage}
              </p>
            </LeadSection>
          )}
          <LeadSection
            title="Follow up"
            description="Keep notes and call logs together for the next conversation."
          >
            <form
              className="space-y-4"
              noValidate
              onSubmit={async (event) => {
                event.preventDefault();
                if (guard.current || pending || review || noteReview || !ready)
                  return;
                guard.current = true;
                setMessage("");
                const data = new FormData(event.currentTarget);
                if (!noteUncertain) {
                  form.setValue(
                    "kind",
                    String(data.get("kind")) as Entry["kind"],
                  );
                  form.setValue("body", String(data.get("body") || ""));
                }
                await form.handleSubmit(saveEntry, () => {
                  guard.current = false;
                })(event);
              }}
            >
              <Field>
                <FieldLabel htmlFor="entry-kind">Entry type</FieldLabel>
                <NativeSelect
                  id="entry-kind"
                  {...form.register("kind")}
                  disabled={!ready || pending || noteUncertain}
                >
                  <option value="note">Note</option>
                  <option value="call">Call log</option>
                </NativeSelect>
              </Field>
              <Field>
                <FieldLabel htmlFor="entry-body">
                  {kind === "call" ? "Call log" : "Note"}
                </FieldLabel>
                <Textarea
                  id="entry-body"
                  {...form.register("body")}
                  rows={5}
                  maxLength={5000}
                  placeholder={
                    kind === "call"
                      ? "Record the conversation and next steps…"
                      : "Add useful context for this lead…"
                  }
                  disabled={!ready || pending || noteUncertain}
                  aria-invalid={!!form.formState.errors.body}
                  aria-describedby={
                    form.formState.errors.body ? "entry-error" : undefined
                  }
                />
                <FieldError id="entry-error">
                  {form.formState.errors.body?.message}
                </FieldError>
              </Field>
              {noteReview && (
                <Button
                  type="button"
                  variant="outline"
                  disabled={pending}
                  onClick={() => setNoteReview(false)}
                >
                  I have reviewed the latest activity
                </Button>
              )}
              <SubmitButton
                pending={pending && operation === "note"}
                label={
                  noteUncertain
                    ? "Retry same entry"
                    : kind === "call"
                      ? "Save call log"
                      : "Add note"
                }
                pendingLabel={
                  kind === "call" ? "Saving call log…" : "Adding note…"
                }
                disabled={!ready || pending || review || noteReview}
              />
            </form>
          </LeadSection>
          <LeadSection title="Activity">
            <ol className="space-y-0">
              {activity.items.map((event) => (
                <li
                  key={event.id}
                  className="relative border-s border-border pb-7 ps-6 last:pb-0"
                >
                  <span
                    aria-hidden="true"
                    className="absolute -start-[5px] top-1.5 size-2.5 rounded-full border-2 border-card bg-primary"
                  />
                  <h3 className="text-sm font-medium break-words">
                    {activityTitle(event)}
                  </h3>
                  <p className="mt-1 text-xs leading-5 text-muted-foreground">
                    {event.actor?.name || "Website"} ·{" "}
                    <LeadDate value={event.createdAt} />{" "}
                    {new Date(event.createdAt).toLocaleTimeString("en-GB", {
                      timeZone: "Asia/Dubai",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                  {event.note && (
                    <p className="mt-3 text-sm leading-7 break-words whitespace-pre-wrap">
                      {event.note.body}
                    </p>
                  )}
                </li>
              ))}
            </ol>
            {activity.items.length === 0 && (
              <p className="text-sm text-muted-foreground">
                No activity to display.
              </p>
            )}
            {activity.items.length < activity.total && (
              <Button
                variant="outline"
                className="w-full"
                disabled={loadingMore || pending}
                onClick={async () => {
                  if (loadingMore) return;
                  setLoadingMore(true);
                  setMoreError("");
                  try {
                    const result = await getActivity(
                      lead.id,
                      activity.page + 1,
                    );
                    setActivity((previous) => ({
                      ...result,
                      items: [
                        ...previous.items,
                        ...result.items.filter(
                          (item) =>
                            !previous.items.some(
                              (existing) => existing.id === item.id,
                            ),
                        ),
                      ],
                    }));
                  } catch (error) {
                    if (!handleDenied(error))
                      setMoreError(
                        "More activity could not be loaded. Try again.",
                      );
                  } finally {
                    setLoadingMore(false);
                  }
                }}
              >
                {loadingMore ? "Loading activity…" : "Load more"}
              </Button>
            )}
            {moreError && (
              <Alert variant="destructive">
                <AlertDescription>{moreError}</AlertDescription>
              </Alert>
            )}
          </LeadSection>
        </div>
      </div>
    </main>
  );
}
