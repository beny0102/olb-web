import type { Metadata } from "next";
import Link from "next/link";
import { PortalFooter } from "@/components/portal/footer";
import { PortalHeader } from "@/components/portal/header";
import { PortalLeaders } from "@/components/portal/leaders";
import { PortalOffline } from "@/components/portal/offline";
import { Arrow } from "@/components/portal/primitives";
import { SeasonSwitcher } from "@/components/portal/season-switcher";
import { PortalStandings } from "@/components/portal/standings";
import { getI18n } from "@/lib/i18n/server";
import { fetchSeasonStatsPage } from "@/lib/stats";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return {
    title: t("portal.stats.metaTitle"),
    description: t("portal.stats.metaDescription"),
  };
}

export default async function StatsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { t } = await getI18n();
  const params = await searchParams;
  const seasonParam = Array.isArray(params.season) ? params.season[0] : params.season;
  const { seasons, season, stats } = await fetchSeasonStatsPage(seasonParam);

  if (seasons.length === 0) {
    return (
      <>
        <PortalHeader active="stats" />
        <PortalOffline />
        <PortalFooter />
      </>
    );
  }

  return (
    <>
      <PortalHeader active="stats" />
      <main>
        <section aria-labelledby="stats-title" className="bg-band text-band-ink">
          <div className="mx-auto w-full max-w-[1440px] px-4 py-8 md:px-8">
            <div className="flex flex-wrap items-center gap-2">
              <span className="bg-accent px-2 py-1 font-label-caps text-label-caps uppercase text-band-ink">
                {t("portal.stats.badge")}
              </span>
              {season ? (
                <span className="font-label-caps text-label-caps uppercase text-band-muted">
                  {season.name} ·{" "}
                  {season.status === "active"
                    ? t("portal.stats.active")
                    : t("portal.stats.archived")}
                </span>
              ) : null}
            </div>

            <h1
              id="stats-title"
              className="mt-4 font-display text-display-hero-mobile uppercase sm:text-display-hero"
            >
              {t("portal.stats.title")}
            </h1>
            <p className="mt-4 max-w-3xl font-body text-body-md text-band-muted">
              {t("portal.stats.intro")}
            </p>
            <div className="mt-5 flex flex-wrap gap-4 font-label-caps text-label-caps uppercase">
              <Link
                href="#posiciones"
                className="text-gold transition-colors hover:text-band-ink"
              >
                {t("portal.stats.standings")} <Arrow />
              </Link>
              <Link href="#bateo" className="text-gold transition-colors hover:text-band-ink">
                {t("portal.stats.batting")} <Arrow />
              </Link>
              <Link href="#pitcheo" className="text-gold transition-colors hover:text-band-ink">
                {t("portal.stats.pitching")} <Arrow />
              </Link>
            </div>
          </div>
        </section>

        <SeasonSwitcher seasons={seasons} activeId={season?.id ?? null} basePath="/stats" />

        {stats ? (
          <>
            <PortalStandings groups={stats.groups} />
            <div className="mx-auto w-full max-w-[1440px] px-4 pb-12 md:px-8">
              <PortalLeaders stats={stats} />
            </div>
          </>
        ) : (
          <div className="mx-auto w-full max-w-[1440px] px-4 py-10 md:px-8">
            <div className="border-l-4 border-accent bg-surface-low p-6">
              <span className="font-label-caps text-label-caps uppercase text-accent">
                {t("portal.stats.unavailable")}
              </span>
              <h2 className="mt-2 font-display text-headline-lg-mobile uppercase text-ink sm:text-headline-lg">
                {t("portal.stats.apiMissing")}
              </h2>
              <p className="mt-3 max-w-2xl font-body text-body-md text-ink-muted">
                {t("portal.stats.apiMissingBodyLead")}{" "}
                <span className="font-mono">/seasons/:id/stats</span>{" "}
                {t("portal.stats.apiMissingBodyTail")}
              </p>
              <Link
                href="/"
                className="mt-5 inline-flex items-center gap-2 bg-band px-5 py-3 font-body text-[12px] font-bold uppercase tracking-[0.08em] text-band-ink transition-colors hover:bg-accent"
              >
                {t("portal.common.backHome")} <Arrow />
              </Link>
            </div>
          </div>
        )}
      </main>
      <PortalFooter />
    </>
  );
}
