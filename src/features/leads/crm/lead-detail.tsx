"use client";
import { leadErrorMessage } from "../data/error-message";
import {
  useCrmCopy,
  crmValidationMessage,
  type CrmCopy,
} from "@/i18n/crm-copy";

import { Link } from "@/i18n/navigation";
import {
  Suspense,
  useRef,
  useState,
  useTransition,
  type ReactNode,
} from "react";
import { useRouter } from "@/i18n/navigation";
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
import { useLocaleNavigationGuard } from "@/i18n/locale-navigation-guard";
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
function activityTitle(event: Activity, copy: CrmCopy) {
  if (event.temperatureChange)
    return copy("Temperature changed · {from} → {to}", {
      from: copy(temperatureLabels[event.temperatureChange.from]),
      to: copy(temperatureLabels[event.temperatureChange.to]),
    });
  if (event.note)
    return copy(event.note.kind === "call" ? "Call logged" : "Note added");
  if (event.assignment)
    return copy("Assignment changed · {from} → {to}", {
      from: event.assignment.from?.name || copy("Unassigned"),
      to: event.assignment.to?.name || copy("Unassigned"),
    });
  if (event.stageChange)
    return copy("Stage changed · {from} → {to}", {
      from: copy(stageLabels[event.stageChange.from]),
      to: copy(stageLabels[event.stageChange.to]),
    });
  if (event.changedFields.length) return copy("Details updated");
  return copy(event.actor ? "Manual lead created" : "Inquiry received");
}

export function LeadDetail({
  initialLead,
  initialActivity,
  manager,
  back,
  saved,
  viewings,
  documents,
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
  documents?: ReactNode;
  tasks?: ReactNode;
  portalStatus?: Promise<LinkStatus | null | false>;
  dealLookup?: DealByLead | null;
}) {
  const copy = useCrmCopy();
  const ready = useClientReady();
  const router = useRouter();
  const [lead, setLead] = useState(initialLead);
  const [activity, setActivity] = useState(initialActivity);
  const [denied, setDenied] = useState(false);
  const [message, setMessage] = useState("");
  const [announcement, setAnnouncement] = useState(
    saved ? copy("Lead saved.") : "",
  );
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
  useDirtyForm(
    form.formState.isDirty ||
      temperature !== lead.temperature ||
      selected !== lead.stage,
  );
  useLocaleNavigationGuard({
    pending,
    uncertain: review || noteUncertain || noteReview,
  });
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
          copy(
            "The latest lead could not be loaded. Reload before making another change.",
          ),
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
                copy(
                  "This lead changed. Review its current stage and save your selected stage again.",
                ),
              );
            return;
          }
          setMessage(leadErrorMessage(copy, result.error));
          return;
        }
        setLead(result.data);
        setSelected(result.data.stage);
        setConfirmStage(false);
        setAnnouncement(copy("Stage saved."));
        await reload();
        startTransition(() => router.refresh());
      } catch {
        await reload();
        setMessage(
          copy(
            "The stage result could not be confirmed. Review the latest stage before saving again.",
          ),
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
                  ? copy(
                      "The current saved temperature matches your selection. Review the latest activity.",
                    )
                  : copy(
                      "Review the current saved temperature, then explicitly save your preserved selection again.",
                    ),
              );
          } else setMessage(leadErrorMessage(copy, result.error));
          return;
        }
        setLead(result.data);
        temperatureForm.reset({ temperature: result.data.temperature });
        setAnnouncement(copy("Temperature saved."));
        await reload();
        startTransition(() => router.refresh());
      } catch {
        const fresh = await reload();
        if (fresh)
          setMessage(
            copy(
              "The temperature result could not be confirmed. Review the current saved temperature before saving again.",
            ),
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
                copy(
                  "This lead changed. Review the latest activity, then explicitly save your preserved entry again.",
                ),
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
          setMessage(leadErrorMessage(copy, result.error));
          return;
        }
        setLead((value) => ({ ...value, version: result.data.leadVersion }));
        form.reset({ kind: "note", body: "" });
        receipt.current = undefined;
        setNoteUncertain(false);
        setNoteReview(false);
        setAnnouncement(
          current.entry.kind === "call"
            ? copy("Call log saved.")
            : copy("Note added."),
        );
        await reload();
      } catch {
        setNoteUncertain(true);
        setMessage(
          copy(
            "The entry could not be confirmed. Explicitly retry with the same submission key to avoid duplicates.",
          ),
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
            {copy("This lead is no longer available to your account.")}{" "}
            <Link href="/crm/leads?view=mine" className="underline">
              {copy("My leads")}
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
        {copy("← Back to leads")}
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
            {copy("Received")}
            <LeadDate value={lead.createdAt} />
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
            {copy("Edit details")}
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
                {copy("Reload latest lead")}
              </Button>
            )}
          </AlertDescription>
        </Alert>
      )}
      <div className="grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(17rem,1fr)]">
        <aside className="min-w-0 space-y-6 lg:col-start-2 lg:row-start-1">
          <LeadSection title={copy("Contact details")}>
            <dl className="space-y-4 text-sm">
              <div>
                <dt className="text-xs text-muted-foreground">
                  {copy("Phone")}
                </dt>
                <dd className="mt-1 break-all">
                  {lead.phone ? (
                    <a
                      href={`tel:${lead.phone}`}
                      className="inline-flex min-h-11 items-center text-primary underline"
                    >
                      <bdi dir="ltr">{lead.phone}</bdi>
                    </a>
                  ) : (
                    copy("No phone provided")
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">
                  {copy("Email")}
                </dt>
                <dd className="mt-1 break-all">
                  {lead.email ? (
                    <a
                      href={`mailto:${lead.email}`}
                      className="inline-flex min-h-11 items-center text-primary underline"
                    >
                      <bdi dir="ltr">{lead.email}</bdi>
                    </a>
                  ) : (
                    copy("No email provided")
                  )}
                </dd>
              </div>
            </dl>
          </LeadSection>
          {portalStatus !== undefined && (
            <div id="lead-connection">
              <Suspense
                fallback={
                  <span role="status" className="sr-only">
                    {copy("Loading client connection…")}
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
            </div>
          )}
          <LeadSection title={copy("Requirements")}>
            <p className="text-sm">
              {lead.purpose === "rent"
                ? copy("Looking to rent")
                : copy("Looking to buy")}
            </p>
            <p className="text-sm text-muted-foreground">
              {budgetLabel(lead.budgetFils, lead.purpose, copy)}
            </p>
            <div className="border-t border-border pt-4">
              <h3 className="text-xs font-semibold text-muted-foreground">
                {copy("Property")}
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
                  lead.property?.title || copy("No property selected")
                )}
              </p>
              {lead.property?.location && (
                <p className="mt-1 text-xs text-muted-foreground">
                  {lead.property.location}
                </p>
              )}
              {lead.property && !lead.property.available && (
                <p className="mt-2 text-xs text-muted-foreground">
                  {copy("Unavailable · retained property context")}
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
            title={copy("Lead temperature")}
            description={copy(
              "Assess interest and readiness independently of the sales stage.",
            )}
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
                label={copy("Temperature")}
                help={copy(
                  "Hot: ready soon. Warm: interested with decisions pending. Cold: low current engagement or a distant timeline.",
                )}
                {...temperatureForm.register("temperature")}
                disabled={!ready || pending || review || noteUncertain}
                error={crmValidationMessage(
                  copy,
                  temperatureForm.formState.errors.temperature?.message,
                )}
              >
                {Object.entries(temperatureLabels).map(([value, label]) => (
                  <option key={value} value={value}>
                    {copy(label)}
                  </option>
                ))}
              </SelectField>
              <SubmitButton
                pending={pending && operation === "temperature"}
                label={copy("Save temperature")}
                pendingLabel={copy("Saving temperature…")}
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
          <LeadSection title={copy("Lead stage")}>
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
                <FieldLabel htmlFor="detail-stage">{copy("Stage")}</FieldLabel>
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
                      {copy(stageLabels[stage])}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
              {confirmStage && (
                <Alert>
                  <AlertDescription>
                    {copy("Mark this lead as {stage}?", {
                      stage: copy(stageLabels[selected]),
                    })}{" "}
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setConfirmStage(false);
                        setSelected(lead.stage);
                      }}
                    >
                      {copy("Cancel")}
                    </Button>
                  </AlertDescription>
                </Alert>
              )}
              <SubmitButton
                className="w-full"
                pending={pending && operation === "stage"}
                label={
                  confirmStage
                    ? copy("Confirm {v0}", { v0: copy(stageLabels[selected]) })
                    : copy("Save stage")
                }
                pendingLabel={copy("Saving stage…")}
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
          <LeadSection title={copy("Assignment")}>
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
            aria-label={copy("Tasks")}
            className="min-w-0 rounded-xl border border-border bg-card p-4 sm:p-6"
          >
            <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold">{copy("Tasks")}</h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  {copy("Dated follow-ups and their history for this lead.")}
                </p>
              </div>
              {lead.assignedAgent?.available &&
                !["won", "lost"].includes(lead.stage) && (
                  <Link
                    href={`/crm/tasks/new?leadId=${lead.id}`}
                    className={buttonVariants()}
                  >
                    {copy("Add follow-up")}
                  </Link>
                )}
            </div>
            {(!lead.assignedAgent?.available ||
              ["won", "lost"].includes(lead.stage)) && (
              <p className="mb-5 text-sm text-muted-foreground">
                {!lead.assignedAgent?.available
                  ? copy("Assign an active Agent before adding a follow-up.")
                  : copy(
                      "Won or lost leads cannot receive new follow-ups.",
                    )}{" "}
                {copy(
                  "Existing open tasks can still be completed or cancelled.",
                )}
              </p>
            )}
            {tasks}
          </section>
          {documents}
          <LeadSection
            title={copy("Viewings")}
            description={copy(
              "Appointments and history for this lead, one week at a time.",
            )}
          >
            <div className="mb-5">
              {lead.assignedAgent?.available &&
              !["won", "lost"].includes(lead.stage) ? (
                <Link
                  href={`/crm/viewings/new?leadId=${lead.id}`}
                  className={buttonVariants()}
                >
                  {copy("Schedule viewing")}
                </Link>
              ) : (
                <p className="text-sm text-muted-foreground">
                  {!lead.assignedAgent?.available
                    ? copy(
                        "Assign an active Agent using the Assignment controls before scheduling.",
                      )
                    : copy("Won or lost leads cannot be scheduled.")}
                </p>
              )}
            </div>
            {viewings}
          </LeadSection>
          {lead.originalMessage && (
            <LeadSection title={copy("Original inquiry")}>
              <p className="text-sm leading-7 break-words whitespace-pre-wrap">
                {lead.originalMessage}
              </p>
            </LeadSection>
          )}
          <LeadSection
            title={copy("Follow up")}
            description={copy(
              "Keep notes and call logs together for the next conversation.",
            )}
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
                <FieldLabel htmlFor="entry-kind">
                  {copy("Entry type")}
                </FieldLabel>
                <NativeSelect
                  id="entry-kind"
                  {...form.register("kind")}
                  disabled={!ready || pending || noteUncertain}
                >
                  <option value="note">{copy("Note")}</option>
                  <option value="call">{copy("Call log")}</option>
                </NativeSelect>
              </Field>
              <Field>
                <FieldLabel htmlFor="entry-body">
                  {kind === "call" ? copy("Call log") : copy("Note")}
                </FieldLabel>
                <Textarea
                  id="entry-body"
                  {...form.register("body")}
                  rows={5}
                  maxLength={5000}
                  placeholder={
                    kind === "call"
                      ? copy("Record the conversation and next steps…")
                      : copy("Add useful context for this lead…")
                  }
                  disabled={!ready || pending || noteUncertain}
                  aria-invalid={!!form.formState.errors.body}
                  aria-describedby={
                    form.formState.errors.body ? "entry-error" : undefined
                  }
                />
                <FieldError id="entry-error">
                  {crmValidationMessage(
                    copy,
                    form.formState.errors.body?.message,
                  )}
                </FieldError>
              </Field>
              {noteReview && (
                <Button
                  type="button"
                  variant="outline"
                  disabled={pending}
                  onClick={() => setNoteReview(false)}
                >
                  {copy("I have reviewed the latest activity")}
                </Button>
              )}
              <SubmitButton
                pending={pending && operation === "note"}
                label={
                  noteUncertain
                    ? copy("Retry same entry")
                    : kind === "call"
                      ? copy("Save call log")
                      : copy("Add note")
                }
                pendingLabel={
                  kind === "call"
                    ? copy("Saving call log…")
                    : copy("Adding note…")
                }
                disabled={!ready || pending || review || noteReview}
              />
            </form>
          </LeadSection>
          <LeadSection title={copy("Activity")}>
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
                    {activityTitle(event, copy)}
                  </h3>
                  <p className="mt-1 text-xs leading-5 text-muted-foreground">
                    {event.actor?.name || copy("Website")} ·{" "}
                    <LeadDate value={event.createdAt} />{" "}
                    {new Date(event.createdAt).toLocaleTimeString(
                      copy.locale === "ar" ? "ar-AE" : "en-GB",
                      {
                        numberingSystem: "latn",
                        timeZone: "Asia/Dubai",
                        hour: "2-digit",
                        minute: "2-digit",
                      },
                    )}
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
                {copy("No activity to display.")}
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
                        copy("More activity could not be loaded. Try again."),
                      );
                  } finally {
                    setLoadingMore(false);
                  }
                }}
              >
                {loadingMore ? copy("Loading activity…") : copy("Load more")}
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
