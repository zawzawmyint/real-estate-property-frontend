"use client";
import { useFormatter, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Files } from "./files";
import {
  base,
  personal,
  type DocumentRequest,
  type Snapshot,
  type Version,
  type Recipient,
} from "./model";
import type { Intent } from "./document-dialog";

const card = "min-w-0 space-y-3 rounded-xl border border-border bg-card p-4";
const controls = "flex flex-wrap items-center gap-2";
export function DocumentLists({
  data,
  leadId,
  enquiry,
  open,
  refresh,
}: {
  data: Snapshot;
  leadId?: string;
  enquiry?: string;
  open?: (intent: Intent) => void;
  refresh: () => void;
}) {
  const t = useTranslations("portal.documents");
  const format = useFormatter();
  const {
    requests,
    library,
    records,
    shared,
    linkRevision,
    clientName,
    writable,
  } = data;
  const path = "/api/v1/" + base(leadId);
  const client = !leadId;
  const Heading = client ? "h2" : "h3";
  const staffContext = [enquiry, clientName].filter(Boolean).join(" · ");
  const grants = library.flatMap((item) =>
    item.grants.map((grant) => ({ grant, version: item.currentVersion })),
  );
  function date(value: string) {
    return format.dateTime(new Date(value), {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Asia/Dubai",
    });
  }
  function recipient(row: Partial<Recipient>) {
    return [row.enquiryLabel, row.agentDisplayName || t("unassigned")].join(
      " · ",
    );
  }
  function name(item: Pick<Version, "type" | "label">) {
    return item.label || t(item.type);
  }
  function versionText(version: Version) {
    return [
      name(version),
      date(version.createdAt),
      "#" + version.versionId.slice(-8),
      ...version.files.map((file) => file.displayName),
    ].join(" · ");
  }
  function control(intent: Intent, primary = false) {
    return (
      <Button
        type="button"
        size="sm"
        variant={primary ? "default" : "outline"}
        disabled={!open}
        onClick={() => open?.(intent)}
      >
        {t(intent.title)}
      </Button>
    );
  }
  function versionDetails(version: Version, suffix: string) {
    return (
      <>
        <h4 className="font-semibold">
          <bdi>{name(version)}</bdi>
        </h4>
        <p className="text-muted-foreground">
          {t("version")} · {date(version.createdAt)} ·{" "}
          <bdi>#{version.versionId.slice(-8)}</bdi>
        </p>
        <Files
          context={versionText(version)}
          path={path + "/" + suffix}
          files={version.files}
          refresh={refresh}
        />
      </>
    );
  }
  function requestCard(row: DocumentRequest) {
    const {
      id,
      revision,
      submission,
      allowedActions,
      overdue,
      dueDate,
      rejectionReason,
      message,
    } = row;
    const can = (action: DocumentRequest["allowedActions"][number]) =>
      allowedActions.includes(action);
    const target = { id, expectedRevision: revision };
    const context =
      (client ? recipient(row) : staffContext) + " · " + name(row);
    const isPersonal = personal.some((v) => v === row.type);
    return (
      <article id={"request-" + id} key={id} className={card}>
        <div className={controls}>
          <h4 className="me-auto font-semibold">
            <bdi>{name(row)}</bdi>
          </h4>
          <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium">
            {t(row.status)}
          </span>
          {overdue && <strong className="text-primary">{t("overdue")}</strong>}
        </div>
        {dueDate && (
          <p>
            {t("due")} · <bdi>{dueDate}</bdi>
          </p>
        )}
        {message && (
          <p dir="auto" className="whitespace-pre-wrap">
            {message}
          </p>
        )}
        {rejectionReason && (
          <p className="border-s-2 border-primary ps-3 font-medium">
            {t("rejected")} · <bdi>{rejectionReason}</bdi>
          </p>
        )}
        {submission && (
          <>
            <p className="text-muted-foreground">
              {t(
                submission.uploaderRole === "client"
                  ? "fromClient"
                  : "fromStaff",
              )}{" "}
              · {date(submission.createdAt)}
            </p>
            <Files
              context={[
                context,
                date(submission.createdAt),
                "#" +
                  ("versionId" in submission
                    ? submission.versionId
                    : submission.submissionId
                  ).slice(-8),
              ].join(" · ")}
              key={revision}
              files={submission.files}
              path={path + "/requests/" + id}
              refresh={refresh}
            />
          </>
        )}
        {client && can("submit") && (
          <>
            {control(
              {
                title: "submit",
                context,
                notice:
                  t("access") + " " + t(isPersonal ? "saveCopy" : "leadOnly"),
                path: "requests/" + id + "/submit",
                fields: { expectedRevision: revision },
              },
              true,
            )}
            {isPersonal &&
              library
                .filter(
                  (item) =>
                    item.currentVersion.type === row.type &&
                    (!submission ||
                      !("versionId" in submission) ||
                      item.currentVersion.versionId !== submission.versionId),
                )
                .map(({ currentVersion: v }) => (
                  <div
                    key={v.versionId}
                    className="space-y-2 border-t border-border pt-3"
                  >
                    <p>
                      <bdi>{versionText(v)}</bdi>
                    </p>
                    <Files
                      context={versionText(v)}
                      path={path + "/library/" + v.documentId}
                      files={v.files}
                      refresh={refresh}
                    />
                    {control({
                      title: "reuse",
                      context: context + " · " + versionText(v),
                      notice: t("access"),
                      fields: { ...target, versionId: v.versionId },
                    })}
                  </div>
                ))}
          </>
        )}
        {!client && (
          <div className={controls}>
            {can("review") && submission && (
              <>
                {control({ title: "verify", context, fields: target }, true)}
                {control({ title: "reject", context, fields: target })}
              </>
            )}
            {linkRevision &&
              can("submit") &&
              control({
                title: "onBehalf",
                context,
                notice: t("leadOnly"),
                path: "requests/" + id + "/submission",
                fields: { expectedRevision: revision, linkRevision },
              })}
            {linkRevision &&
              can("remind") &&
              control({
                title: "remind",
                context,
                notice: t("reminderNote"),
                fields: { ...target, linkRevision },
              })}
            {linkRevision &&
              can("cancel") &&
              control({
                title: "cancel",
                context,
                notice: t("cancelNote"),
                fields: { ...target, linkRevision },
              })}
          </div>
        )}
      </article>
    );
  }
  const groups = new Map<string, DocumentRequest[]>();
  for (const row of requests) {
    const group = client ? recipient(row) : staffContext;
    const rows = groups.get(group) ?? [];
    rows.push(row);
    groups.set(group, rows);
  }
  const empty = <p className="text-muted-foreground">{t("empty")}</p>;
  return (
    <div className="min-w-0 space-y-7">
      <section className="space-y-3">
        <div className={controls}>
          <Heading className="me-auto text-base font-semibold">
            {t("requests")}
          </Heading>
          {!client &&
            writable &&
            linkRevision &&
            control(
              {
                title: "request",
                context: staffContext,
                notice: t("requestNote"),
                fields: { linkRevision },
              },
              true,
            )}
        </div>
        {!client && !linkRevision && (
          <a
            href="#lead-connection"
            className="inline-flex min-h-11 items-center text-primary underline"
          >
            {t("invite")}
          </a>
        )}
        {!requests.length && empty}
        {Array.from(groups, ([label, rows]) => {
          const verified = rows.filter(
            (row) => row.status === "verified",
          ).length;
          const required = rows.filter(
            (row) => row.status !== "cancelled",
          ).length;
          return (
            <section key={label} className="space-y-3">
              {client && (
                <div className={controls}>
                  <h3 className="me-auto font-medium">
                    <bdi>{label}</bdi>
                  </h3>
                  {required > 0 && (
                    <span>
                      {t("progress", { verified, required })}
                      {verified === required ? " · " + t("complete") : ""}
                    </span>
                  )}
                </div>
              )}
              {rows.map(requestCard)}
            </section>
          );
        })}
      </section>
      {client ? (
        <>
          <section className="space-y-3">
            <div className={controls}>
              <Heading className="me-auto text-base font-semibold">
                {t("library")}
              </Heading>
              {control(
                {
                  title: "addPrivate",
                  path: "library",
                  context: t("privateNote"),
                },
                true,
              )}
            </div>
            {!library.length && empty}
            {library.map(({ revision, currentVersion: v, grants }) => (
              <article key={v.versionId} className={card}>
                {versionDetails(v, "library/" + v.documentId)}
                <p>{t("shareCount", { count: grants.length })}</p>
                {control({
                  title: "replace",
                  path: "library/" + v.documentId + "/versions",
                  context: name(v),
                  notice: t("versionNote"),
                  fields: { expectedRevision: revision },
                })}
              </article>
            ))}
          </section>
          <section className="space-y-3">
            <Heading className="text-base font-semibold">{t("manage")}</Heading>
            {!grants.length && empty}
            {grants.map(({ grant, version }) => {
              const context = [
                name(version),
                recipient(grant),
                t(
                  grant.versionId === version.versionId ? "latest" : "previous",
                ),
                date(grant.sharedAt),
              ].join(" · ");
              return (
                <article key={grant.grantId} className={card}>
                  <p>
                    <bdi>{context}</bdi>
                  </p>
                  {control({
                    title: "revoke",
                    context,
                    notice: t("revokeNote"),
                    fields: {
                      id: grant.grantId,
                      expectedRevision: grant.revision,
                    },
                  })}
                </article>
              );
            })}
          </section>
          <section className="space-y-3">
            <Heading className="text-base font-semibold">{t("shared")}</Heading>
            {!shared.length && empty}
            {shared.map((row) => (
              <article key={row.shareId} className={card}>
                <p>
                  <bdi>{row.enquiryLabel}</bdi> · {date(row.sharedAt)}
                </p>
                {versionDetails(row.version, "shared/" + row.shareId)}
                <p className="text-muted-foreground">{t("returnNote")}</p>
              </article>
            ))}
          </section>
        </>
      ) : (
        <section className="space-y-3">
          <div className={controls}>
            <Heading className="me-auto text-base font-semibold">
              {t("records")}
            </Heading>
            {writable &&
              control({
                title: "addRecord",
                path: "records",
                context: enquiry ?? "",
                notice: t("recordNote"),
              })}
          </div>
          {!records.length && empty}
          {records.map(
            ({
              version: v,
              revision,
              dealId,
              allowedActions,
              activeShareId,
              activeShareRevision,
            }) => {
              const context = staffContext + " · " + versionText(v);
              return (
                <article key={v.versionId} className={card}>
                  {versionDetails(v, "records/" + v.documentId)}
                  <p>
                    {t(activeShareId ? "active" : "private")}
                    {dealId ? " · " + t("linkedDeal") : ""}
                  </p>
                  <div className={controls}>
                    {allowedActions.includes("replace") &&
                      control({
                        title: "replace",
                        context,
                        notice: t("versionNote"),
                        path: "records/" + v.documentId + "/versions",
                        fields: { expectedRevision: revision },
                      })}
                    {allowedActions.includes("share") &&
                      linkRevision &&
                      control(
                        {
                          title: "share",
                          context,
                          notice: t("shareNote"),
                          fields: {
                            id: v.documentId,
                            versionId: v.versionId,
                            expectedRevision: revision,
                            linkRevision,
                          },
                        },
                        true,
                      )}
                    {allowedActions.includes("withdraw") &&
                      activeShareId &&
                      activeShareRevision !== null &&
                      control({
                        title: "withdraw",
                        context,
                        notice: t("withdrawNote"),
                        fields: {
                          id: activeShareId,
                          expectedRevision: activeShareRevision,
                        },
                      })}
                  </div>
                </article>
              );
            },
          )}
        </section>
      )}
    </div>
  );
}
