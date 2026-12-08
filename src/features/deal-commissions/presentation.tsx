import type { ReactNode } from "react";
import Link from "next/link";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { buttonVariants } from "@/components/ui/button-variants";
import { Badge } from "@/components/ui/badge";
import { collectionLabels, paymentLabels } from "./input";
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
  return (
    <Badge variant={value === "fully_received" ? "secondary" : "outline"}>
      {collectionLabels[value]}
    </Badge>
  );
}

export function PaymentBadge({
  value,
}: {
  value: DealListItem["paymentStatus"];
}) {
  return (
    <Badge
      variant={
        value === "fully_paid" || value === "ready_to_pay"
          ? "secondary"
          : "outline"
      }
    >
      {paymentLabels[value]}
    </Badge>
  );
}

export function BusinessDate({ value }: { value: string }) {
  return (
    <time dateTime={value}>
      {new Intl.DateTimeFormat("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "Asia/Dubai",
      }).format(new Date(value))}
    </time>
  );
}

export function RecordedDate({ value }: { value: string }) {
  return (
    <time dateTime={value}>
      {new Intl.DateTimeFormat("en-GB", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Asia/Dubai",
      }).format(new Date(value))}{" "}
      Dubai
    </time>
  );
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

export function CommissionNotice({
  message,
  retry,
  resetHref,
}: {
  message: string;
  retry?: boolean;
  resetHref?: string;
}) {
  return (
    <Alert variant="destructive">
      <AlertDescription className="flex flex-wrap items-center gap-3">
        <span>{message}</span>
        {retry && <RetryCommissionRead />}
        {resetHref && <DealLink href={resetHref}>Clear filters</DealLink>}
      </AlertDescription>
    </Alert>
  );
}
