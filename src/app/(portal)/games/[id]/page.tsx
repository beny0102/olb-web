import Link from "next/link";
import { notFound } from "next/navigation";
import { LiveGame } from "@/components/live-game";
import { PortalFooter } from "@/components/portal/footer";
import { PortalHeader } from "@/components/portal/header";
import { SummaryGame } from "@/components/portal/summary-game";
import { fetchGamePage } from "@/lib/api";
import { shortGameId } from "@/lib/league";
import { fetchLeagueGame, fetchLeagueSeason } from "@/lib/league-api";
import { getI18n } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

export default async function GamePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { t } = await getI18n();
  const league = await fetchLeagueGame(id);

  if (league.kind === "degraded") {
    return (
      <>
        <PortalHeader active={null} />
        <main className="mx-auto w-full max-w-[1440px] px-4 py-8 md:px-8">
          <div className="mx-auto max-w-xl border border-line-strong bg-raised p-6">
            <p className="font-label-caps text-label-caps uppercase text-accent">
              {t("portal.game.leagueUnavailable")}
            </p>
            <p className="mt-2 font-body text-body-md leading-relaxed text-ink-muted">
              {t("portal.game.leagueUnavailableBody")}
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <a
                href={`/games/${encodeURIComponent(id)}`}
                className="inline-flex items-center border-b-2 border-transparent bg-band px-4 py-2 font-body text-[12px] font-bold uppercase tracking-[0.08em] text-band-ink transition-colors hover:border-accent"
              >
                {t("common.retry")}
              </a>
              <Link
                href="/"
                className="inline-flex items-center border border-line-strong px-4 py-2 font-body text-[12px] font-bold uppercase tracking-[0.08em] text-ink transition-colors hover:bg-surface-low"
              >
                {t("portal.common.back")}
              </Link>
            </div>
          </div>
        </main>
        <PortalFooter />
      </>
    );
  }

  if (league.kind === "found" && (league.detail.game.coverage !== "full" || league.detail.summary)) {
    let seasonName: string | null = null;
    let competitionName: string | null = null;
    if (league.detail.game.seasonId) {
      try {
        const overview = await fetchLeagueSeason(league.detail.game.seasonId);
        seasonName = overview.season.name;
        competitionName =
          overview.competitions.find((row) => row.id === league.detail.game.competitionId)?.name ??
          null;
      } catch {
        seasonName = null;
        competitionName = null;
      }
    }

    return (
      <>
        <PortalHeader active={null} />
        <main className="mx-auto w-full max-w-[1440px] px-4 py-8 md:px-8">
          <div className="flex flex-col gap-6">
            <nav
              aria-label={t("portal.game.routeLabel")}
              className="flex items-center gap-2 font-label-caps text-label-caps uppercase text-ink-muted"
            >
              <Link href="/" className="transition-colors hover:text-ink">
                {t("portal.game.breadcrumbGames")}
              </Link>
              <span aria-hidden="true">/</span>
              <span className="truncate text-ink">{shortGameId(league.detail.game.id)}</span>
            </nav>

            <SummaryGame
              detail={league.detail}
              seasonName={seasonName}
              competitionName={competitionName}
            />
          </div>
        </main>
        <PortalFooter />
      </>
    );
  }

  const data = await fetchGamePage(id);

  if (data.kind === "missing") notFound();

  if (data.kind !== "ok") {
    const title =
      data.kind === "offline"
        ? t("portal.game.apiOffline")
        : data.kind === "busy"
          ? t("portal.game.apiBusy")
          : t("portal.game.apiUnavailable");
    const body =
      data.kind === "offline" ? (
        <>
          {t("portal.game.apiOfflineBodyLead")}{" "}
          <span className="font-mono text-ink">olb-api</span>{" "}
          {t("portal.game.apiOfflineBodyTail")}
        </>
      ) : data.kind === "busy" ? (
        t("portal.game.apiBusyBody")
      ) : (
        t("portal.game.apiUnavailableBody")
      );

    return (
      <>
        <PortalHeader active={null} />
        <main className="mx-auto w-full max-w-[1440px] px-4 py-8 md:px-8">
          <div className="mx-auto max-w-xl border border-line-strong bg-raised p-6">
            <p className="font-label-caps text-label-caps uppercase text-accent">{title}</p>
            <p className="mt-2 font-body text-body-md leading-relaxed text-ink-muted">{body}</p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Link
                href="/demo"
                className="inline-flex items-center border-b-2 border-transparent bg-band px-4 py-2 font-body text-[12px] font-bold uppercase tracking-[0.08em] text-band-ink transition-colors hover:border-accent"
              >
                {t("portal.game.goDemo")}
              </Link>
              <Link
                href="/"
                className="inline-flex items-center border border-line-strong px-4 py-2 font-body text-[12px] font-bold uppercase tracking-[0.08em] text-ink transition-colors hover:bg-surface-low"
              >
                {t("portal.common.back")}
              </Link>
            </div>
          </div>
        </main>
        <PortalFooter />
      </>
    );
  }

  return (
    <>
      <PortalHeader active={null} />
      <main className="mx-auto w-full max-w-[1440px] px-4 py-8 md:px-8">
        <div className="flex flex-col gap-6">
          <nav
            aria-label={t("portal.game.routeLabel")}
            className="flex items-center gap-2 font-label-caps text-label-caps uppercase text-ink-muted"
          >
            <Link href="/" className="transition-colors hover:text-ink">
              {t("portal.game.breadcrumbGames")}
            </Link>
            <span aria-hidden="true">/</span>
            <span className="truncate text-ink">{data.game.id.slice(0, 13)}…</span>
          </nav>

          <LiveGame
            game={data.game}
            initialState={data.state}
            initialEvents={data.events}
            initialBoxScore={data.boxScore}
          />
        </div>
      </main>
      <PortalFooter />
    </>
  );
}
