import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Brand } from "@/components/layout/brand";
import { NavigationPending } from "@/components/ui/navigation-pending";
import { buttonVariants } from "@/components/ui/button-variants";

export function PublicFooter() {
  const t = useTranslations("common");
  return (
    <footer className="public-footer mt-auto">
      <div className="public-container">
        <div className="public-footer-cta">
          <p className="display-heading">{t("footerCta")}</p>
          <Link
            href="/contact"
            className={buttonVariants({ variant: "outline", tone: "inverse" })}
          >
            {t("contactUs")} <NavigationPending />
          </Link>
        </div>
        <div className="public-footer-navigation">
          <Brand inverse />
          <nav aria-label={t("footerNav")}>
            {(
              [
                ["/properties?purpose=sale", t("buy")],
                ["/properties?purpose=rent", t("rent")],
                ["/agents", t("agents")],
                ["/contact", t("contact")],
                ["/login", t("staffLogin")],
              ] as const
            ).map(([href, label]) => (
              <Link
                key={href}
                href={href}
                className={href === "/login" ? "footer-staff-link" : undefined}
              >
                {label}
                <NavigationPending />
              </Link>
            ))}
          </nav>
        </div>
        <div className="public-footer-bottom">
          <p>{t("rights", { year: String(new Date().getFullYear()) })}</p>
          <p>{t("tagline")}</p>
        </div>
      </div>
    </footer>
  );
}
