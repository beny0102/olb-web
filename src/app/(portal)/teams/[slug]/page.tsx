import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PortalFooter } from "@/components/portal/footer";
import { PortalHeader } from "@/components/portal/header";
import { PortalOffline } from "@/components/portal/offline";
import { Arrow, SectionHeader, StatusBadge } from "@/components/portal/primitives";
import { formatPct, formatScheduledStart, formatTime } from "@/lib/format";
import { fetchTeamSeason } from "@/lib/league-api";
import {
  fetchPortalData,
  gameStatus,
  isSummaryGame,
  orderSlate,
  scoreOf,
  shortGameId,
  teamAbbr,
  teamFromSlug,
  teamSlug,
  type PortalData,
  type PortalGame,
} from "@/lib/league";
import { LOCALE_TAG } from "@/lib/i18n/config";
import { getI18n } from "@/lib/i18n/server";
import type { Translate } from "@/lib/i18n/types";
import type { LeagueRosterEntry, LeagueStandingGroup, LeagueStandingRow } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return {
    title: t("portal.teams.metaTitle"),
    description: t("portal.teams.metaDescription"),
  };
}

function clubGames(games: readonly PortalGame[], team: string): PortalGame[] {
  return orderSlate(
    games.filter(
      (entry) => entry.game.homeTeam === team || entry.game.awayTeam === team,
    ),
  );
}

function opponent(entry: PortalGame, team: string): string {
  return entry.game.homeTeam === team ? entry.game.awayTeam : entry.game.homeTeam;
}

function side(entry: PortalGame, team: string): "home" | "away" {
  return entry.game.homeTeam === team ? "home" : "away";
}

/** Score oriented to the club first, e.g. `4–2`; `—` when the game has no score. */
function clubScore(entry: PortalGame, team: string): string {
  const score = scoreOf(entry);
  if (!score) return "—";
  return entry.game.homeTeam === team ? `${score.home}–${score.away}` : `${score.away}–${score.home}`;
}

function namesIn(data: PortalData): string[] {
  const teams = data.teams.map((row) => row.teamName);
  const standings = data.standingGroups.flatMap((group) =>
    group.teams.map((row) => row.team),
  );
  const games = data.games.flatMap((entry) => [entry.game.homeTeam, entry.game.awayTeam]);
  return [...new Set([...teams, ...standings, ...games])];
}

function recordFor(
  groups: readonly LeagueStandingGroup[],
  team: string,
): { row: LeagueStandingRow; group: LeagueStandingGroup } | null {
  const wanted = teamSlug(team);
  for (const group of groups) {
    const row = group.teams.find((entry) => teamSlug(entry.team) === wanted);
    if (row) return { row, group };
  }
  return null;
}

function Roster({
  team,
  roster,
  t,
}: {
  team: string;
  roster: readonly LeagueRosterEntry[];
  t: Translate;
}) {
  return (
    <section
      aria-labelledby="club-roster-title"
      className="mx-auto w-full max-w-[1440px] px-4 pb-8 md:px-8"
    >
      <SectionHeader
        id="club-roster-title"
        kicker={t("portal.teams.rosterKicker")}
        title={t("portal.teams.rosterTitle")}
        action={
          <span className="font-label-caps text-label-caps uppercase text-ink-muted">
            {roster.length === 1
              ? t("portal.teams.rosterCountOne", { count: roster.length })
              : t("portal.teams.rosterCountOther", { count: roster.length })}
          </span>
        }
      />

      {roster.length === 0 ? (
        <p className="border border-line-strong bg-raised p-6 font-body text-body-md text-ink-muted">
          {t("portal.teams.rosterEmpty")}
        </p>
      ) : (
        <div className="overflow-x-auto border border-line-strong bg-raised">
          <table className="w-full min-w-[30rem] border-collapse text-left">
            <caption className="sr-only">
              {t("portal.teams.rosterCaption", { team })}
            </caption>
            <thead>
              <tr className="border-b-2 border-band bg-table-head font-label-caps text-label-caps uppercase text-ink-muted">
                <th scope="col" className="px-3 py-2">
                  {t("portal.teams.colJersey")}
                </th>
                <th scope="col" className="px-3 py-2">
                  {t("portal.teams.colPlayer")}
                </th>
                <th scope="col" className="px-3 py-2">
                  {t("portal.teams.colPosition")}
                </th>
              </tr>
            </thead>
            <tbody>
              {roster.map((entry) => (
                <tr
                  key={entry.id}
                  className="border-b border-line bg-raised transition-colors even:bg-table-alt hover:bg-surface-low"
                >
                  <td className="px-3 py-2 font-display text-tabular-stats text-ink-muted">
                    {entry.jersey ?? "—"}
                  </td>
                  <th
                    scope="row"
                    className="px-3 py-2 font-display text-title-md uppercase text-ink"
                  >
                    {entry.namePublic
                      ? `${entry.firstName} ${entry.lastName}`.trim()
                      : entry.displayName}
                  </th>
                  <td className="px-3 py-2 font-label-caps text-label-caps uppercase text-ink-muted">
                    {entry.primaryPosition ?? "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export default async function TeamPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { slug } = await params;
  const { locale, t } = await getI18n();
  const localeTag = LOCALE_TAG[locale];
  const query = await searchParams;
  const seasonParam = Array.isArray(query.season) ? query.season[0] : query.season;
  const data = await fetchPortalData(seasonParam);

  if (!data) {
    return (
      <div data-team={slug}>
        <PortalHeader active={null} />
        <PortalOffline />
        <PortalFooter />
      </div>
    );
  }

  const team = teamFromSlug(slug, namesIn(data));
  if (!team) notFound();

  const games = clubGames(data.games, team);
  const finals = games.filter((entry) => gameStatus(entry) === "final");
  const live = games.find((entry) => gameStatus(entry) === "live") ?? null;
  const next = games.find((entry) => gameStatus(entry) === "scheduled") ?? null;
  const last = finals[0] ?? null;
  const recordInfo = recordFor(data.standingGroups, team);
  const record = recordInfo?.row ?? null;
  const teamSeason =
    data.teams.find(
      (entry) =>
        entry.teamName === team ||
        entry.name === team ||
        teamSlug(entry.teamName) === teamSlug(team),
    ) ?? null;

  let roster: LeagueRosterEntry[] = [];
  if (teamSeason) {
    try {
      roster = (await fetchTeamSeason(teamSeason.id)).roster;
    } catch {
      roster = [];
    }
  }

  return (
    <div data-team={teamSlug(team)}>
      <PortalHeader active={null} />
      <main>
        <section aria-labelledby="club-title" className="bg-band text-band-ink">
          <div className="mx-auto w-full max-w-[1440px] px-4 py-8 md:px-8">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="bg-accent px-2 py-1 font-label-caps text-label-caps uppercase text-band-ink">
                    {t("portal.teams.clubCompetition", {
                      competition: recordInfo?.group.competitionName || t("common.leagueName"),
                    })}
                  </span>
                  {live ? (
                    <StatusBadge status="live" label={t("portal.status.live")} />
                  ) : null}
                  <Link
                    href="/#posiciones"
                    className="font-label-caps text-label-caps uppercase text-band-muted transition-colors hover:text-band-ink"
                  >
                    {t("portal.teams.standings")} <Arrow />
                  </Link>
                </div>

                <h1
                  id="club-title"
                  className="mt-4 break-words font-display text-display-hero-mobile uppercase sm:text-display-hero"
                >
                  {team}
                </h1>

                {record ? (
                  <dl className="mt-6 grid max-w-md grid-cols-3 gap-4 border-t border-band-ink/20 pt-4">
                    <div>
                      <dt className="font-label-caps text-label-caps uppercase text-band-muted">
                        {t("portal.teams.record")}
                      </dt>
                      <dd className="mt-1 font-display text-tabular-stats">
                        {record.w}-{record.l}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-label-caps text-label-caps uppercase text-band-muted">
                        {t("portal.teams.pct")}
                      </dt>
                      <dd className="mt-1 font-display text-tabular-stats">
                        {formatPct(record.pct)}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-label-caps text-label-caps uppercase text-band-muted">
                        {t("portal.teams.runs")}
                      </dt>
                      <dd className="mt-1 font-display text-tabular-stats">
                        {record.runsFor}/{record.runsAgainst}
                      </dd>
                    </div>
                  </dl>
                ) : (
                  <p className="mt-6 border-t border-band-ink/20 pt-4 font-body text-body-md text-band-muted">
                    {t("portal.teams.noStanding")}
                  </p>
                )}
              </div>

              <div
                aria-hidden="true"
                className="grid size-24 shrink-0 place-items-center border-2 border-gold bg-accent font-display text-headline-lg uppercase text-band-ink sm:size-28 sm:text-display-hero-mobile"
              >
                {teamAbbr(team)}
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4 border-t border-band-ink/20 pt-4 sm:grid-cols-2">
              <div>
                <span className="font-label-caps text-label-caps uppercase text-gold">
                  {live ? t("portal.teams.live") : t("portal.teams.nextGame")}
                </span>
                <p className="mt-1 font-body text-body-md">
                  {live ? (
                    <Link
                      href={`/games/${live.game.id}`}
                      className="underline decoration-gold underline-offset-4 transition-colors hover:text-gold"
                    >
                      {team} {clubScore(live, team)} {opponent(live, team)}
                    </Link>
                  ) : next ? (
                    `${opponent(next, team)} · ${
                      formatScheduledStart(next.game.scheduledStart, localeTag) ??
                      t("portal.teams.unconfirmed")
                    }`
                  ) : (
                    t("portal.teams.noScheduled")
                  )}
                </p>
              </div>
              <div>
                <span className="font-label-caps text-label-caps uppercase text-gold">
                  {t("portal.teams.lastResult")}
                </span>
                <p className="mt-1 font-body text-body-md">
                  {last
                    ? `${team} ${clubScore(last, team)} ${opponent(last, team)} · ${t(
                        `portal.common.${side(last, team)}`,
                      )}`
                    : t("portal.teams.noFinals")}
                </p>
              </div>
            </div>
          </div>
        </section>

        <Roster team={team} roster={roster} t={t} />

        <section
          aria-labelledby="club-games-title"
          className="mx-auto w-full max-w-[1440px] px-4 py-8 md:px-8"
        >
          <SectionHeader
            id="club-games-title"
            kicker={t("portal.teams.gamesKicker")}
            title={t("portal.teams.gamesTitle")}
            action={
              <span className="font-label-caps text-label-caps uppercase text-ink-muted">
                {games.length === 1
                  ? t("portal.teams.gamesCountOne", { count: games.length })
                  : t("portal.teams.gamesCountOther", { count: games.length })}
              </span>
            }
          />

          {games.length === 0 ? (
            <p className="border border-line-strong bg-raised p-6 font-body text-body-md text-ink-muted">
              {t("portal.teams.gamesEmpty")}
            </p>
          ) : (
            <div className="overflow-x-auto border border-line-strong bg-raised">
              <table className="w-full min-w-[44rem] border-collapse text-left">
                <caption className="sr-only">
                  {t("portal.teams.gamesCaption", { team })}
                </caption>
                <thead>
                  <tr className="border-b-2 border-band bg-table-head font-label-caps text-label-caps uppercase text-ink-muted">
                    <th scope="col" className="px-3 py-2">
                      {t("portal.teams.colDate")}
                    </th>
                    <th scope="col" className="px-3 py-2">
                      {t("portal.teams.colOpponent")}
                    </th>
                    <th scope="col" className="px-3 py-2">
                      {t("portal.teams.colCondition")}
                    </th>
                    <th scope="col" className="px-3 py-2">
                      {t("portal.teams.colStatus")}
                    </th>
                    <th scope="col" className="px-3 py-2 text-right">
                      {t("portal.teams.colScoreStart")}
                    </th>
                    <th scope="col" className="px-3 py-2 text-right">
                      {t("portal.teams.colRecord")}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {games.map((entry) => {
                    const status = gameStatus(entry);
                    const summary = isSummaryGame(entry);
                    const action = summary
                      ? t("portal.teams.actionSummary")
                      : status === "final"
                        ? t("portal.teams.actionRecord")
                        : t("portal.teams.actionView");
                    const start = formatScheduledStart(
                      entry.game.scheduledStart,
                      localeTag,
                    );
                    const startTime =
                      start && entry.game.scheduledStart
                        ? formatTime(entry.game.scheduledStart, localeTag)
                        : null;
                    return (
                      <tr
                        key={entry.game.id}
                        className="border-b border-line bg-raised transition-colors even:bg-table-alt hover:bg-surface-low"
                      >
                        <td className="px-3 py-3 font-body text-body-sm text-ink-muted">
                          {start ?? t("portal.teams.noDate")}
                        </td>
                        <th
                          scope="row"
                          className="px-3 py-3 font-display text-title-md uppercase text-ink"
                        >
                          {opponent(entry, team)}
                        </th>
                        <td className="px-3 py-3 font-label-caps text-label-caps uppercase text-ink-muted">
                          {t(`portal.common.${side(entry, team)}`)}
                        </td>
                        <td className="px-3 py-3">
                          <StatusBadge
                            status={status}
                            label={t(`portal.status.${status}`)}
                          />
                        </td>
                        <td className="px-3 py-3 text-right font-display text-tabular-stats text-ink">
                          {status === "scheduled"
                            ? (startTime ?? t("portal.teams.unconfirmed"))
                            : `${teamAbbr(team)} ${clubScore(entry, team)} ${teamAbbr(
                                opponent(entry, team),
                              )}`}
                        </td>
                        <td className="px-3 py-3 text-right">
                          <Link
                            href={`/games/${entry.game.id}`}
                            aria-label={t("portal.teams.actionAria", {
                              action,
                              id: shortGameId(entry.game.id),
                            })}
                            className="inline-flex items-center gap-1 font-label-caps text-label-caps uppercase text-accent transition-colors hover:text-ink"
                          >
                            {action} <Arrow />
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
      <PortalFooter />
    </div>
  );
}
