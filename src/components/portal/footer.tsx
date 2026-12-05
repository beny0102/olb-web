import Link from "next/link";
import { CONTRACT_VERSION } from "@/lib/league";
import { getI18n } from "@/lib/i18n/server";

const LINK_CLASS = "transition-colors hover:text-ink";

export async function PortalFooter() {
  const { t } = await getI18n();

  return (
    <footer className="border-t border-line bg-surface-low">
      <div className="mx-auto w-full max-w-[1440px] px-4 py-10 md:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div>
            <div className="font-display text-headline-sm uppercase text-ink">
              {t("common.leagueName")}
            </div>
            <p className="mt-2 max-w-xs font-body text-body-sm text-ink-muted">
              {t("portal.footer.aboutLead")}{" "}
              <span className="font-mono">olb-api</span>
              {t("portal.footer.aboutTail")}
            </p>
            <div className="mt-4 font-label-caps text-label-caps uppercase text-accent">
              {t("portal.footer.contractLine", { version: CONTRACT_VERSION })}
            </div>
          </div>

          <div>
            <div className="mb-3 font-label-caps text-label-caps uppercase text-ink">
              {t("portal.footer.navigation")}
            </div>
            <ul className="space-y-1.5 font-body text-body-sm text-ink-muted">
              <li>
                <Link href="/" className={LINK_CLASS}>
                  {t("portal.nav.home")}
                </Link>
              </li>
              <li>
                <Link href="/#jornada" className={LINK_CLASS}>
                  {t("portal.nav.games")}
                </Link>
              </li>
              <li>
                <Link href="/stats" className={LINK_CLASS}>
                  {t("portal.nav.stats")}
                </Link>
              </li>
              <li>
                <Link href="/demo" className={LINK_CLASS}>
                  {t("portal.footer.staticDemo")}
                </Link>
              </li>
              <li>
                <a
                  href="https://github.com/beny0102/olb"
                  rel="noreferrer"
                  target="_blank"
                  className={LINK_CLASS}
                >
                  {t("portal.nav.whitepaper")}
                </a>
              </li>
            </ul>
          </div>

          <div>
            <div className="mb-3 font-label-caps text-label-caps uppercase text-ink">
              {t("portal.footer.project")}
            </div>
            <ul className="space-y-1.5 font-body text-body-sm text-ink-muted">
              <li>
                <a
                  href="https://github.com/beny0102/olb-contract"
                  rel="noreferrer"
                  target="_blank"
                  className={LINK_CLASS}
                >
                  {t("portal.footer.contractSchemas")}
                </a>
              </li>
              <li>
                <a
                  href="https://github.com/beny0102/olb-api"
                  rel="noreferrer"
                  target="_blank"
                  className={LINK_CLASS}
                >
                  {t("portal.footer.apiRecord")}
                </a>
              </li>
              <li>
                <a
                  href="https://github.com/beny0102/olb-web"
                  rel="noreferrer"
                  target="_blank"
                  className={LINK_CLASS}
                >
                  {t("portal.footer.thisViewer")}
                </a>
              </li>
            </ul>
          </div>

          <div>
            <div className="mb-3 font-label-caps text-label-caps uppercase text-ink">
              {t("portal.footer.record")}
            </div>
            <p className="font-body text-body-sm text-ink-muted">
              {t("portal.footer.recordNote")}
            </p>
            <div className="mt-3 font-label-caps text-label-caps uppercase text-accent">
              {t("portal.footer.license")}
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-2 border-t border-line pt-4 font-label-caps text-label-caps uppercase text-ink-muted md:flex-row md:items-center md:justify-between">
          <span>{t("portal.footer.copyright", { year: new Date().getFullYear() })}</span>
          <span>{t("portal.footer.dataSource")}</span>
        </div>
      </div>
    </footer>
  );
}
