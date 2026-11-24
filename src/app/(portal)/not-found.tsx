import Link from "next/link";
import { PortalFooter } from "@/components/portal/footer";
import { PortalHeader } from "@/components/portal/header";
import { Arrow } from "@/components/portal/primitives";
import { getI18n } from "@/lib/i18n/server";

export default async function PortalNotFound() {
  const { t } = await getI18n();
  return (
    <>
      <PortalHeader active={null} />
      <main className="mx-auto w-full max-w-[1440px] px-4 py-16 md:px-8">
        <div className="max-w-2xl">
          <div className="border-b border-line pb-4">
            <span className="block font-label-caps text-label-caps uppercase text-accent">
              {t("portal.notFound.kicker")}
            </span>
            <h1 className="mt-1 font-display text-headline-md uppercase text-ink sm:text-headline-lg">
              {t("portal.notFound.clubTitle")}
            </h1>
          </div>

          <p className="mt-4 max-w-xl font-body text-body-md text-ink-muted">
            {t("portal.notFound.clubBody")}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-2">
            <Link
              href="/"
              className="inline-flex items-center gap-2 border-b-2 border-transparent bg-band px-6 py-3 font-body text-[12px] font-bold uppercase tracking-[0.08em] text-band-ink transition-colors hover:border-accent"
            >
              {t("portal.common.backHome")} <Arrow />
            </Link>
            <Link
              href="/#posiciones"
              className="inline-flex items-center gap-2 border border-band bg-transparent px-6 py-3 font-body text-[12px] font-bold uppercase tracking-[0.08em] text-band transition-colors hover:bg-band hover:text-band-ink"
            >
              {t("portal.notFound.standings")} <Arrow />
            </Link>
          </div>
        </div>
      </main>
      <PortalFooter />
    </>
  );
}
