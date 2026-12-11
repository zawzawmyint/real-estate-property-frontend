import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

export default function NotFound() {
  const t = useTranslations("common");
  return (
    <main id="main-content" className="mx-auto max-w-xl px-6 py-24">
      <p className="text-sm font-medium text-primary">404</p>
      <h1 className="mt-4 text-3xl font-semibold">{t("missingHeading")}</h1>
      <p className="mt-4 mb-8 leading-7 text-muted-foreground">
        {t("missingBody")}
      </p>
      <Link
        href="/"
        className="font-medium text-primary underline underline-offset-4"
      >
        {t("home")}
      </Link>
    </main>
  );
}
