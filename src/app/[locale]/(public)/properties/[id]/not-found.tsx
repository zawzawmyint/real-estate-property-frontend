import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

export default function PropertyNotFound() {
  const t = useTranslations("public.propertyMissing");
  return (
    <main id="main-content" className="public-container py-20 sm:py-28">
      <p className="text-sm font-medium text-primary">404</p>
      <h1 className="display-heading mt-4 text-4xl sm:text-5xl">
        {t("title")}
      </h1>
      <p className="mt-5 max-w-lg text-sm leading-7 text-muted-foreground">
        {t("description")}
      </p>
      <Link
        href="/properties?purpose=sale"
        className="mt-6 inline-flex min-h-11 items-center text-sm font-medium text-primary underline underline-offset-4"
      >
        {t("explore")}
      </Link>
      <Link
        href="/"
        className="ms-6 inline-flex min-h-11 items-center text-sm font-medium text-primary underline underline-offset-4"
      >
        {t("home")}
      </Link>
    </main>
  );
}
