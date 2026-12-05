import type { Metadata } from "next";
import { PortalFeaturedGame } from "@/components/portal/featured-game";
import { PortalFooter } from "@/components/portal/footer";
import { PortalHeader } from "@/components/portal/header";
import { PortalLedger } from "@/components/portal/ledger";
import { PortalOffline } from "@/components/portal/offline";
import { PortalPatrimony } from "@/components/portal/patrimony";
import { PortalScoreCards } from "@/components/portal/score-cards";
import { SeasonSwitcher } from "@/components/portal/season-switcher";
import { PortalSlate } from "@/components/portal/slate";
import { PortalStandings } from "@/components/portal/standings";
import { PortalStatusBar } from "@/components/portal/status-bar";
import { PortalTicker } from "@/components/portal/ticker";
import { fetchPortalOutcome, selectFeatured } from "@/lib/league";
import { getI18n } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return {
    title: t("portal.home.metaTitle"),
    description: t("portal.home.metaDescription"),
  };
}

export default async function PortalPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const seasonParam = Array.isArray(params.season) ? params.season[0] : params.season;
  const outcome = await fetchPortalOutcome(seasonParam);

  if (outcome.kind !== "ok") {
    return (
      <>
        <PortalHeader />
        <PortalOffline variant={outcome.kind} />
        <PortalFooter />
      </>
    );
  }

  const data = outcome.data;

  return (
    <>
      <PortalHeader />
      <main>
        <PortalTicker games={data.games} />
        <PortalStatusBar gameCount={data.games.length} fetchedAt={data.fetchedAt} health={data.health} />
        <SeasonSwitcher seasons={data.seasons} activeId={data.season?.id ?? null} />
        <PortalScoreCards games={data.games} />
        <PortalFeaturedGame entry={selectFeatured(data.games)} />
        <PortalSlate games={data.games} />
        <PortalLedger games={data.games} />
        <PortalStandings groups={data.standingGroups} />
        <PortalPatrimony />
      </main>
      <PortalFooter />
    </>
  );
}
