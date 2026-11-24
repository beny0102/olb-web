import Link from "next/link";
import { formatPct } from "@/lib/format";
import { teamSlug } from "@/lib/league";
import type { LeagueSeasonStats } from "@/lib/types";
import { getI18n } from "@/lib/i18n/server";
import { SectionHeader } from "./primitives";

const MOBILE_HINT =
  "mb-2 font-label-caps text-label-caps uppercase text-ink-muted md:hidden";

function EmptyLeaders({ empty }: { empty: string }) {
  return (
    <p className="border border-line-strong bg-raised px-4 py-6 font-body text-body-sm text-ink-muted">
      {empty}
    </p>
  );
}

export async function PortalLeaders({ stats }: { stats: LeagueSeasonStats }) {
  const { t } = await getI18n();
  const { batting, pitching } = stats;

  return (
    <div className="space-y-10">
      <section id="bateo" aria-labelledby="bateo-title" className="scroll-mt-24">
        <SectionHeader
          id="bateo-title"
          kicker={t("portal.leaders.kicker")}
          title={t("portal.leaders.battingTitle")}
          action={
            <span className="font-label-caps text-label-caps uppercase text-ink-muted">
              {batting.length === 1
                ? t("portal.leaders.battersOne", { count: batting.length })
                : t("portal.leaders.battersOther", { count: batting.length })}
            </span>
          }
        />
        <p className="mb-3 max-w-3xl font-body text-body-sm text-ink-muted">
          {t("portal.leaders.battingNote")}
        </p>

        {batting.length === 0 ? (
          <EmptyLeaders empty={t("portal.leaders.battingEmpty")} />
        ) : (
          <>
            <p className={MOBILE_HINT}>{t("portal.common.mobileTableHint")}</p>
            <div className="overflow-x-auto border border-line-strong bg-raised">
              <table className="w-full min-w-[58rem] border-collapse text-left">
                <caption className="sr-only">{t("portal.leaders.battingCaption")}</caption>
                <thead>
                  <tr className="border-b-2 border-band bg-table-head font-label-caps text-label-caps uppercase text-ink-muted">
                    <th scope="col" className="px-3 py-2">
                      {t("portal.leaders.colPlayer")}
                    </th>
                    <th scope="col" className="px-3 py-2">
                      {t("portal.leaders.colTeam")}
                    </th>
                    {["PA", "AB", "H", "HR", "RBI", "BB", "SO", "AVG"].map((label) => (
                      <th key={label} scope="col" className="px-3 py-2 text-right">
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {batting.map((player) => (
                    <tr
                      key={player.playerId}
                      className="border-b border-line bg-raised transition-colors even:bg-table-alt hover:bg-surface-low"
                    >
                      <th
                        scope="row"
                        className="px-3 py-3 font-display text-title-lg uppercase text-ink"
                      >
                        {player.player}
                        {player.jersey || player.position ? (
                          <span className="mt-0.5 block font-body text-[11px] font-normal normal-case tracking-normal text-ink-muted">
                            {[player.jersey ? `#${player.jersey}` : null, player.position]
                              .filter(Boolean)
                              .join(" · ")}
                          </span>
                        ) : null}
                      </th>
                      <td className="px-3 py-3 font-body text-body-sm text-ink-muted">
                        <Link
                          href={`/teams/${teamSlug(player.team)}`}
                          className="transition-colors hover:text-accent hover:underline"
                        >
                          {player.team}
                        </Link>
                      </td>
                      <td className="px-3 py-3 text-right font-display text-tabular-stats text-ink">
                        {player.pa}
                      </td>
                      <td className="px-3 py-3 text-right font-display text-tabular-stats text-ink">
                        {player.ab}
                      </td>
                      <td className="px-3 py-3 text-right font-display text-tabular-stats text-ink">
                        {player.h}
                      </td>
                      <td className="px-3 py-3 text-right font-display text-tabular-stats text-ink">
                        {player.hr}
                      </td>
                      <td className="px-3 py-3 text-right font-display text-tabular-stats text-ink">
                        {player.rbi}
                      </td>
                      <td className="px-3 py-3 text-right font-display text-tabular-stats text-ink">
                        {player.bb}
                      </td>
                      <td className="px-3 py-3 text-right font-display text-tabular-stats text-ink">
                        {player.so}
                      </td>
                      <td className="px-3 py-3 text-right font-display text-tabular-stats text-ink">
                        {player.avg === null ? "—" : formatPct(player.avg)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      <section id="pitcheo" aria-labelledby="pitcheo-title" className="scroll-mt-24">
        <SectionHeader
          id="pitcheo-title"
          kicker={t("portal.leaders.kicker")}
          title={t("portal.leaders.pitchingTitle")}
          action={
            <span className="font-label-caps text-label-caps uppercase text-ink-muted">
              {pitching.length === 1
                ? t("portal.leaders.pitchersOne", { count: pitching.length })
                : t("portal.leaders.pitchersOther", { count: pitching.length })}
            </span>
          }
        />
        <p className="mb-3 max-w-3xl font-body text-body-sm text-ink-muted">
          {t("portal.leaders.pitchingNote")}
        </p>

        {pitching.length === 0 ? (
          <EmptyLeaders empty={t("portal.leaders.pitchingEmpty")} />
        ) : (
          <>
            <p className={MOBILE_HINT}>{t("portal.common.mobileTableHint")}</p>
            <div className="overflow-x-auto border border-line-strong bg-raised">
              <table className="w-full min-w-[42rem] border-collapse text-left">
                <caption className="sr-only">{t("portal.leaders.pitchingCaption")}</caption>
                <thead>
                  <tr className="border-b-2 border-band bg-table-head font-label-caps text-label-caps uppercase text-ink-muted">
                    <th scope="col" className="px-3 py-2">
                      {t("portal.leaders.colPlayer")}
                    </th>
                    <th scope="col" className="px-3 py-2">
                      {t("portal.leaders.colTeam")}
                    </th>
                    {[
                      t("portal.leaders.colPitches"),
                      "SO",
                      "BB",
                      t("portal.leaders.colAppearances"),
                    ].map((label) => (
                      <th key={label} scope="col" className="px-3 py-2 text-right">
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {pitching.map((player) => (
                    <tr
                      key={player.playerId}
                      className="border-b border-line bg-raised transition-colors even:bg-table-alt hover:bg-surface-low"
                    >
                      <th
                        scope="row"
                        className="px-3 py-3 font-display text-title-lg uppercase text-ink"
                      >
                        {player.player}
                        {player.jersey || player.position ? (
                          <span className="mt-0.5 block font-body text-[11px] font-normal normal-case tracking-normal text-ink-muted">
                            {[player.jersey ? `#${player.jersey}` : null, player.position]
                              .filter(Boolean)
                              .join(" · ")}
                          </span>
                        ) : null}
                      </th>
                      <td className="px-3 py-3 font-body text-body-sm text-ink-muted">
                        <Link
                          href={`/teams/${teamSlug(player.team)}`}
                          className="transition-colors hover:text-accent hover:underline"
                        >
                          {player.team}
                        </Link>
                      </td>
                      <td className="px-3 py-3 text-right font-display text-tabular-stats text-ink">
                        {player.pitches}
                      </td>
                      <td className="px-3 py-3 text-right font-display text-tabular-stats text-ink">
                        {player.so}
                      </td>
                      <td className="px-3 py-3 text-right font-display text-tabular-stats text-ink">
                        {player.bb}
                      </td>
                      <td className="px-3 py-3 text-right font-display text-tabular-stats text-ink">
                        {player.appearances}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
