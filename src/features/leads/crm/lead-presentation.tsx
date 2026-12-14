import { useCrmCopy, createCrmCopy, type CrmCopy } from "@/i18n/crm-copy";
import { Link } from "@/i18n/navigation";
import { leadsHref } from "../data/filters";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/crm/status-badge";
import { stageLabels, sourceLabels, temperatureLabels } from "../data/input";
import type { LeadSummary } from "../data/types";
export function StageBadge({
  stage,
  workspace = false,
}: {
  stage: LeadSummary["stage"];
  workspace?: boolean;
}) {
  const copy = useCrmCopy();
  if (workspace)
    return (
      <StatusBadge
        tone={
          stage === "won"
            ? "success"
            : stage === "contacted" || stage === "viewing_scheduled"
              ? "info"
              : stage === "offer"
                ? "warning"
                : "neutral"
        }
      >
        {copy(stageLabels[stage])}
      </StatusBadge>
    );
  return (
    <Badge variant={stage === "new" ? "default" : "outline"}>
      {copy(stageLabels[stage])}
    </Badge>
  );
}
export function SourceBadge({
  source,
  workspace = false,
}: {
  source: LeadSummary["source"];
  workspace?: boolean;
}) {
  const copy = useCrmCopy();
  if (workspace)
    return <span className="text-sm">{copy(sourceLabels[source])}</span>;
  return <Badge variant="outline">{copy(sourceLabels[source])}</Badge>;
}
export function LeadDate({ value }: { value: string }) {
  const copy = useCrmCopy();
  const date = new Date(value);
  return (
    <time
      dateTime={value}
      title={date.toLocaleString(copy.locale === "ar" ? "ar-AE" : "en-GB", {
        numberingSystem: "latn",
        timeZone: "Asia/Dubai",
        dateStyle: "full",
        timeStyle: "long",
      })}
    >
      {date.toLocaleDateString(copy.locale === "ar" ? "ar-AE" : "en-GB", {
        numberingSystem: "latn",
        timeZone: "Asia/Dubai",
        day: "numeric",
        month: "short",
        year: "numeric",
      })}
    </time>
  );
}
export function TemperatureBadge({
  temperature,
}: {
  temperature: LeadSummary["temperature"];
}) {
  const copy = useCrmCopy();
  if (temperature === "hot")
    return (
      <Badge
        variant="outline"
        className="border-primary/20 bg-primary/10 text-primary"
      >
        {copy("Hot")}
      </Badge>
    );
  return (
    <StatusBadge
      tone={
        temperature === "warm"
          ? "warning"
          : temperature === "cold"
            ? "info"
            : "neutral"
      }
    >
      {copy(temperatureLabels[temperature])}
    </StatusBadge>
  );
}
export function budgetLabel(
  value: number | null,
  purpose: LeadSummary["purpose"],
  copy: CrmCopy = createCrmCopy("en"),
) {
  return value === null
    ? copy("No budget specified")
    : `${new Intl.NumberFormat(copy.locale === "ar" ? "ar-AE" : "en-AE", { numberingSystem: "latn", style: "currency", currency: "AED", maximumFractionDigits: 2 }).format(value / 100)}${purpose === "rent" ? copy(" / year") : ""}`;
}
type AssigneeLead = Pick<LeadSummary, "assignedAgent" | "previousAgentName">;
export function assigneeLabel(
  lead: AssigneeLead,
  copy: CrmCopy = createCrmCopy("en"),
) {
  return lead.assignedAgent
    ? `${lead.assignedAgent.name}${lead.assignedAgent.available ? "" : copy(" (unavailable)")}`
    : lead.previousAgentName
      ? copy("Unassigned · {name} (removed)", { name: lead.previousAgentName })
      : copy("Unassigned");
}

export function AssigneeContext({
  lead,
  manager,
}: {
  lead: AssigneeLead;
  manager: boolean;
}) {
  const copy = useCrmCopy();
  const agent = lead.assignedAgent;
  if (!manager || !agent) return <>{assigneeLabel(lead, copy)}</>;
  return (
    <Link
      href={leadsHref({
        view: "all",
        agentId: agent.id,
        sort: "newest",
        page: 1,
      })}
      aria-label={copy("View leads assigned to {v0}", {
        v0: String(agent.name),
      })}
      className="inline-flex min-h-11 items-center break-words text-primary underline-offset-4 hover:underline"
    >
      {assigneeLabel(lead, copy)}
    </Link>
  );
}
