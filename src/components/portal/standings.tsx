import Link from "next/link";
import { formatPct } from "@/lib/format";
import { teamSlug, visibleStandingGroups } from "@/lib/league";
import type { LeagueStandingGroup } from "@/lib/types";
import { getI18n } from "@/lib/i18n/server";
import { SectionHeader } from "./primitives";

export async function PortalStandings({ groups }: { groups: readonly LeagueStandingGroup[] }) {
  // A one-club table cannot rank anybody; that group is omitted entirely.
  const tables = visibleStandingGroups(groups);
  if (tables.length === 0) return null;
  const { t } = await getI18n();

  const finishedGames = Math.round(
    tables.reduce(
      (sum, group) => sum + group.teams.reduce((rows, row) => rows + row.gamesPlayed, 0),
      0,
    ) / 2,
  );

  return (
    <section id="posiciones" aria-labelledby="posiciones-title" className="scroll-mt-24 pb-8">
      <div className="mx-auto w-full max-w-[1440px] px-4 md:px-8">
        <SectionHeader
          id="posiciones-title"
          kicker={t("portal.standings.kicker")}
          title={tables.length === 1 ? t("portal.standings.title") : t("portal.standings.titlePlural")}
          action={
            <span className="font-label-caps text-label-caps uppercase text-ink-muted">
              {finishedGames === 1
                ? t("portal.standings.finishedOne", { count: finishedGames })
                : t("portal.standings.finishedOther", { count: finishedGames })}
            </span>
          }
        />
        <p className="mb-3 max-w-3xl font-body text-body-sm text-ink-muted">
          {t("portal.standings.note")}
        </p>

        <div className="space-y-6">
          {tables.map((group) => (
            <div key={group.competitionId}>
              {group.competitionName ? (
                <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2 border-l-4 border-accent pl-2">
                  <h3 className="font-display text-title-lg uppercase text-ink">
                    {group.competitionName}
                  </h3>
                  <span className="font-label-caps text-label-caps uppercase text-ink-muted">
                    {t("portal.standings.teams", { count: group.teams.length })}
                  </span>
                </div>
              ) : null}

              <p className="mb-2 font-label-caps text-label-caps uppercase text-ink-muted md:hidden">
                {t("portal.common.mobileTableHint")}
              </p>
              <div className="overflow-x-auto border border-line-strong bg-raised">
                <table className="w-full min-w-[38rem] border-collapse text-left">
                  <caption className="sr-only">
                    {t("portal.standings.caption", {
                      competition: group.competitionName || t("portal.standings.leagueFallback"),
                    })}
                  </caption>
                  <thead>
                    <tr className="border-b-2 border-band bg-table-head font-label-caps text-label-caps uppercase text-ink-muted">
                      <th scope="col" className="px-3 py-2">
                        {t("portal.standings.colTeam")}
                      </th>
                      <th scope="col" className="px-3 py-2 text-right">
                        {t("portal.standings.colW")}
                      </th>
                      <th scope="col" className="px-3 py-2 text-right">
                        {t("portal.standings.colL")}
                      </th>
                      <th scope="col" className="px-3 py-2 text-right">
                        {t("portal.standings.colRS")}
                      </th>
                      <th scope="col" className="px-3 py-2 text-right">
                        {t("portal.standings.colRA")}
                      </th>
                      <th scope="col" className="px-3 py-2 text-right">
                        {t("portal.standings.colPct")}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {group.teams.map((row) => (
                      <tr
                        key={row.teamSeasonId}
                        className="border-b border-line bg-raised transition-colors even:bg-table-alt hover:bg-surface-low"
                      >
                        <th
                          scope="row"
                          className="px-3 py-3 font-display text-title-lg uppercase text-ink"
                        >
                          <Link
                            href={`/teams/${teamSlug(row.team)}`}
                            className="transition-colors hover:text-accent hover:underline"
                          >
                            {row.team}
                          </Link>
                        </th>
                        <td className="px-3 py-3 text-right font-display text-tabular-stats text-ink">
                          {row.w}
                        </td>
                        <td className="px-3 py-3 text-right font-display text-tabular-stats text-ink">
                          {row.l}
                        </td>
                        <td className="px-3 py-3 text-right font-display text-tabular-stats text-ink">
                          {row.runsFor}
                        </td>
                        <td className="px-3 py-3 text-right font-display text-tabular-stats text-ink">
                          {row.runsAgainst}
                        </td>
                        <td className="px-3 py-3 text-right font-display text-tabular-stats text-ink">
                          {formatPct(row.pct)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
