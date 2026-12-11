import { useCrmCopy } from "@/i18n/crm-copy";
import type { ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { buttonVariants } from "@/components/ui/button-variants";
import { Badge } from "@/components/ui/badge";
import { collectionLabels, formatCommissionDate, paymentLabels } from "./input";
import type { DealListItem } from "./types";
import { RetryCommissionRead } from "./retry-button";

export const commissionsPath = "/crm/commissions";

export function DealPanel({
  title,
  children,
  actions,
}: {
  title: string;
  children: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <section className="min-w-0 space-y-4 rounded-xl border border-border bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold">{title}</h2>
        {actions}
      </div>
      {children}
    </section>
  );
}

export function Facts({
  items,
  className = "sm:grid-cols-2",
}: {
  items: ReadonlyArray<readonly [string, ReactNode]>;
  className?: string;
}) {
  return (
    <dl className={`grid min-w-0 gap-4 ${className}`}>
      {items.map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="text-sm text-muted-foreground">{label}</dt>
          <dd className="mt-1 font-medium wrap-anywhere tabular-nums">
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function CollectionBadge({
  value,
}: {
  value: DealListItem["collectionStatus"];
}) {
  const copy = useCrmCopy();
  return (
    <Badge variant={value === "fully_received" ? "secondary" : "outline"}>
      {copy(collectionLabels[value])}
    </Badge>
  );
}

export function PaymentBadge({
  value,
}: {
  value: DealListItem["paymentStatus"];
}) {
  const copy = useCrmCopy();
  return (
    <Badge
      variant={
        value === "fully_paid" || value === "ready_to_pay"
          ? "secondary"
          : "outline"
      }
    >
      {copy(paymentLabels[value])}
    </Badge>
  );
}

export function BusinessDate({ value }: { value: string }) {
  const { locale } = useCrmCopy();
  return <time dateTime={value}>{formatCommissionDate(value, locale)}</time>;
}

export function DealLink({
  href,
  children,
  variant = "outline",
}: {
  href: string;
  children: ReactNode;
  variant?: "outline" | "default" | "ghost";
}) {
  return (
    <Link
      href={href}
      className={buttonVariants({ variant, className: "min-h-11" })}
    >
      {children}
    </Link>
  );
}

export function CommissionRequestId({ value }: { value?: string }) {
  const copy = useCrmCopy();
  return value ? (
    <span>{copy("Request ID: {v0}", { v0: `\u2068${value}\u2069` })}</span>
  ) : null;
}

export function CommissionNotice({
  message,
  requestId,
  retry,
  resetHref,
}: {
  message: string;
  requestId?: string;
  retry?: boolean;
  resetHref?: string;
}) {
  const copy = useCrmCopy();
  return (
    <Alert variant="destructive">
      <AlertDescription className="flex flex-wrap items-center gap-3">
        <span>{message}</span>
        <CommissionRequestId value={requestId} />
        {retry && <RetryCommissionRead />}
        {resetHref && (
          <DealLink href={resetHref}>{copy("Clear filters")}</DealLink>
        )}
      </AlertDescription>
    </Alert>
  );
}
