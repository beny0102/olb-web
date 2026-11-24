import Link from "next/link";
import { CONTRACT_VERSION } from "@/lib/league";
import { getI18n } from "@/lib/i18n/server";
import { Arrow } from "./primitives";

const DOCS = [
  {
    labelKey: "portal.patrimony.docs.whitepaperLabel",
    noteKey: "portal.patrimony.docs.whitepaperNote",
    href: "https://github.com/beny0102/olb",
  },
  {
    labelKey: "portal.patrimony.docs.contractLabel",
    noteKey: "portal.patrimony.docs.contractNote",
    href: "https://github.com/beny0102/olb-contract",
  },
  {
    labelKey: "portal.patrimony.docs.apiLabel",
    noteKey: "portal.patrimony.docs.apiNote",
    href: "https://github.com/beny0102/olb-api",
  },
] as const;

function Shield({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={className}>
      <path
        fill="currentColor"
        d="M12 2 4 5v6c0 5.2 3.4 9.1 8 11 4.6-1.9 8-5.8 8-11V5l-8-3Zm0 3.1 5 1.9V11c0 3.6-2.1 6.6-5 8.1-2.9-1.5-5-4.5-5-8.1V6.9l5-1.8Z"
      />
    </svg>
  );
}

export async function PortalPatrimony() {
  const { t } = await getI18n();

  return (
    <section className="relative overflow-hidden border-t-4 border-gold bg-band py-10 text-band-ink">
      <Shield className="pointer-events-none absolute bottom-2 right-2 size-56 text-band-ink/5" />
      <div className="relative z-10 mx-auto w-full max-w-[1440px] px-4 md:px-8">
        <div className="mb-6 flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
          <div>
            <span className="block font-label-caps text-label-caps uppercase text-gold">
              {t("portal.patrimony.kicker")}
            </span>
            <h2 className="mt-1 font-display text-headline-lg-mobile uppercase sm:text-headline-lg">
              {t("portal.patrimony.title")}
            </h2>
          </div>
          <span className="font-label-caps text-label-caps uppercase text-gold">
            {t("portal.patrimony.badge")}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="flex flex-col justify-between border border-band-ink/25 bg-band-ink/5 p-5 lg:col-span-8">
            <div>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-band-ink/20 pb-2">
                <span className="bg-gold px-2 py-0.5 font-label-caps text-label-caps uppercase text-band">
                  {t("portal.patrimony.foundingAct")}
                </span>
                <span className="font-label-caps text-label-caps uppercase text-band-muted">
                  {t("portal.patrimony.openSource")}
                </span>
              </div>

              <div className="mb-4 flex items-start gap-4">
                <div className="grid size-16 shrink-0 place-items-center border-2 border-gold bg-band text-gold">
                  <Shield className="size-9" />
                </div>
                <div>
                  <span className="block font-label-caps text-label-caps uppercase text-gold">
                    {t("portal.patrimony.project")}
                  </span>
                  <h3 className="mt-0.5 font-display text-headline-sm uppercase">
                    {t("portal.patrimony.headline")}
                  </h3>
                  <p className="mt-1 font-label-caps text-label-caps uppercase text-band-muted">
                    {t("portal.patrimony.tagline")}
                  </p>
                </div>
              </div>

              <p className="max-w-2xl font-body text-body-md text-band-muted">
                {t("portal.patrimony.body")}
              </p>
            </div>

            <div className="mt-5 border-t border-band-ink/20 pt-4">
              <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
                <div>
                  <span className="block font-display text-title-lg text-gold">
                    olb.event/1
                  </span>
                  <span className="font-label-caps text-label-caps uppercase text-band-muted">
                    {t("portal.patrimony.versionedContract", { version: CONTRACT_VERSION })}
                  </span>
                </div>
                <div>
                  <span className="block font-display text-title-lg text-gold">append-only</span>
                  <span className="font-label-caps text-label-caps uppercase text-band-muted">
                    {t("portal.patrimony.immutable")}
                  </span>
                </div>
                <div>
                  <span className="block font-display text-title-lg text-gold">Apache-2.0</span>
                  <span className="font-label-caps text-label-caps uppercase text-band-muted">
                    {t("portal.patrimony.license")}
                  </span>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                <a
                  href="https://github.com/beny0102/olb"
                  rel="noreferrer"
                  target="_blank"
                  className="inline-flex items-center gap-2 bg-gold px-6 py-3 font-body text-[12px] font-bold uppercase tracking-[0.08em] text-band transition-colors hover:bg-band-ink"
                >
                  {t("portal.patrimony.readWhitepaper")}
                </a>
                <Link
                  href="/demo"
                  className="inline-flex items-center gap-2 border border-band-ink px-6 py-3 font-body text-[12px] font-bold uppercase tracking-[0.08em] text-band-ink transition-colors hover:bg-band-ink hover:text-band"
                >
                  {t("portal.common.viewDemo")} <Arrow />
                </Link>
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between border border-band-ink/25 bg-band-ink/5 p-5 lg:col-span-4">
            <div>
              <div className="flex items-center justify-between gap-2 border-b border-band-ink/20 pb-2">
                <span className="font-label-caps text-label-caps uppercase text-gold">
                  {t("portal.patrimony.governance")}
                </span>
                <span className="font-label-caps text-label-caps uppercase text-band-muted">
                  {t("portal.patrimony.repositories")}
                </span>
              </div>
              <ul className="mt-3 space-y-2">
                {DOCS.map((doc) => (
                  <li key={doc.href}>
                    <a
                      href={doc.href}
                      rel="noreferrer"
                      target="_blank"
                      className="block border-b border-band-ink/15 py-2 transition-colors hover:text-gold"
                    >
                      <span className="flex items-center justify-between gap-2 font-label-caps text-label-caps uppercase">
                        {t(doc.labelKey)} <span aria-hidden="true">↗</span>
                      </span>
                      <span className="mt-0.5 block font-body text-body-sm text-band-muted">
                        {t(doc.noteKey)}
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-4 flex items-center justify-between gap-2 border-t border-band-ink/20 pt-3 font-label-caps text-label-caps uppercase text-gold">
              <span>{t("portal.patrimony.openRepository")}</span>
              <a
                href="https://github.com/beny0102"
                rel="noreferrer"
                target="_blank"
                className="text-band-ink underline hover:text-gold"
              >
                {t("portal.patrimony.openGithub")}
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
