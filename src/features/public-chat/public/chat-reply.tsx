import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useEffect, useState } from "react";
import { formatPrice } from "@/features/properties/data/filters";
import { propertyContent } from "@/features/properties/shared/property-content";
import type { PublicChatReply } from "../data/schema";

const linkClass =
  "inline-flex min-h-11 items-center font-medium underline underline-offset-4";

function ReplyText({
  message,
  animate,
}: {
  message: string;
  animate: boolean;
}) {
  const words = message.match(/\S+\s*/g) ?? [];
  const [visibleWords, setVisibleWords] = useState(1);
  const wordCount = words.length;
  const revealing = animate && visibleWords < wordCount;

  useEffect(() => {
    if (!animate || wordCount < 2) return;

    let count = 1;
    const interval = window.setInterval(
      () => {
        count += 1;
        setVisibleWords(count);
        if (count === wordCount) window.clearInterval(interval);
      },
      Math.min(45, 2200 / (wordCount - 1)),
    );

    return () => window.clearInterval(interval);
  }, [animate, wordCount]);

  return (
    <p
      dir="auto"
      className="relative whitespace-pre-line [overflow-wrap:anywhere]"
    >
      <span className={revealing ? "motion-safe:opacity-0" : undefined}>
        {message}
      </span>
      {revealing && (
        <span
          aria-hidden="true"
          className="absolute inset-0 motion-reduce:hidden"
        >
          {words.slice(0, visibleWords).join("")}
        </span>
      )}
    </p>
  );
}

export function ChatReply({
  reply,
  animate,
  onNavigate,
}: {
  reply: PublicChatReply;
  animate: boolean;
  onNavigate: () => void;
}) {
  const t = useTranslations("public.chatReply");
  const p = useTranslations("public.property");
  const locale = useLocale();
  return (
    <div className="grid gap-2">
      <p className="text-xs text-muted-foreground">{t("original")}</p>
      <ReplyText message={reply.message} animate={animate} />
      {reply.sources.length > 0 && (
        <ul aria-label={t("sources")} className="text-xs text-muted-foreground">
          {reply.sources.map((source) => (
            <li key={source.id}>
              <Link
                href={source.path}
                onNavigate={onNavigate}
                className={linkClass}
              >
                {t("source")} · <bdi>{source.title}</bdi>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {reply.properties.length > 0 && (
        <ul aria-label={t("matches")} className="grid gap-2 @lg:grid-cols-2">
          {reply.properties.map((property) => {
            const title = propertyContent(
              property.title,
              property.titleAr,
              locale,
            );
            const href = `/properties/${property.id}`;
            const purpose = property.purpose === "rent" ? t("rent") : t("sale");
            return (
              <li
                key={property.id}
                className="grid gap-1 rounded-xl border border-border bg-card px-3 py-2.5"
              >
                <p className="text-[0.6875rem] tracking-wider text-muted-foreground uppercase">
                  {property.isDemo ? t("demo") : ""}
                  {purpose} · <bdi>{property.community}</bdi>
                </p>
                <p
                  lang={title.lang}
                  dir={title.dir}
                  className="font-semibold [overflow-wrap:anywhere]"
                >
                  {title.text}
                </p>
                <p className="text-xs text-muted-foreground">
                  {p("beds", { count: property.bedrooms })} ·{" "}
                  {formatPrice(property.priceFils, property.purpose, locale)}
                </p>
                <div className="flex flex-wrap gap-x-3 text-xs">
                  <Link
                    href={href}
                    onNavigate={onNavigate}
                    className={linkClass}
                  >
                    {t("view")}
                  </Link>
                  <Link
                    href={`${href}#inquiry-heading`}
                    onNavigate={onNavigate}
                    className={linkClass}
                  >
                    {t("viewing")}
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {(reply.kind === "no_answer" ||
        (reply.kind === "properties" && reply.properties.length === 0)) && (
        <ChatFallbackLinks onNavigate={onNavigate} />
      )}
    </div>
  );
}

export function ChatFallbackLinks({ onNavigate }: { onNavigate: () => void }) {
  const t = useTranslations("public.chatReply");
  return (
    <div className="flex flex-wrap gap-x-3 text-xs">
      <Link href="/properties" onNavigate={onNavigate} className={linkClass}>
        {t("browse")}
      </Link>
      <Link href="/contact" onNavigate={onNavigate} className={linkClass}>
        {t("contact")}
      </Link>
    </div>
  );
}
