import {
  deriveLinescore,
  isSummaryGame,
  scoreOf,
  teamAbbr,
  type PortalGame,
} from "@/lib/league";
import type { Translate } from "@/lib/i18n/types";
import { getI18n } from "@/lib/i18n/server";

function runs(value: number | null): string {
  return value === null ? "–" : String(value);
}

function SummaryLinescore({ entry, t }: { entry: PortalGame; t: Translate }) {
  const score = scoreOf(entry);
  const away = teamAbbr(entry.game.awayTeam);
  const home = teamAbbr(entry.game.homeTeam);

  return (
    <div className="border-l-2 border-band bg-surface-low p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="font-label-caps text-label-caps uppercase text-ink-muted">
          {t("portal.linescore.title")}
        </p>
        <span className="font-label-caps text-label-caps uppercase text-ink-muted">
          {t("portal.linescore.summaryOnly")}
        </span>
      </div>
      {score ? (
        <dl className="mt-2 grid grid-cols-2 gap-2 font-display text-tabular-stats text-ink">
          <div>
            <dt className="font-label-caps text-label-caps uppercase text-ink-muted">{away}</dt>
            <dd>{score.away}</dd>
          </div>
          <div>
            <dt className="font-label-caps text-label-caps uppercase text-ink-muted">{home}</dt>
            <dd className="text-accent">{score.home}</dd>
          </div>
        </dl>
      ) : (
        <p className="mt-1 font-body text-body-sm text-ink-muted">
          {t("portal.linescore.noScore")}
        </p>
      )}
      <p className="mt-2 border-t border-line pt-2 font-body text-body-sm text-ink-muted">
        {t("portal.linescore.summaryNote")}
      </p>
    </div>
  );
}

export async function PortalLinescore({ entry }: { entry: PortalGame }) {
  const { t } = await getI18n();
  if (isSummaryGame(entry)) return <SummaryLinescore entry={entry} t={t} />;

  const line = deriveLinescore(entry.events);
  const score = scoreOf(entry);
  const away = teamAbbr(entry.game.awayTeam);
  const home = teamAbbr(entry.game.homeTeam);
  const total = (side: "away" | "home"): string => {
    if (!score) return "–";
    return String(score[side]);
  };

  if (!line.hasData) {
    return (
      <div className="border-l-2 border-band bg-surface-low p-3">
        <p className="font-label-caps text-label-caps uppercase text-ink-muted">
          {t("portal.linescore.title")}
        </p>
        <p className="mt-1 font-body text-body-sm text-ink-muted">
          {t("portal.linescore.noClosedInnings")}
        </p>
      </div>
    );
  }

  return (
    <>
      <p className="mb-2 font-label-caps text-label-caps uppercase text-ink-muted md:hidden">
        {t("portal.common.mobileTableHint")}
      </p>
      <div className="overflow-x-auto border-l-2 border-band bg-surface-low p-2">
        <table className="w-full min-w-[34rem] border-collapse text-center font-display text-tabular-stats">
          <caption className="sr-only">
            {t("portal.linescore.caption", {
              away: entry.game.awayTeam,
              home: entry.game.homeTeam,
            })}
          </caption>
          <thead>
            <tr className="border-b border-line-strong font-label-caps text-label-caps uppercase text-ink-muted">
              <th scope="col" className="px-2 py-1 text-left">
                {t("portal.linescore.colClub")}
              </th>
              {line.innings.map((inning) => (
                <th key={inning.inning} scope="col" className="min-w-6 px-1 py-1">
                  {inning.inning}
                </th>
              ))}
              <th scope="col" className="bg-raised px-2 py-1 text-ink">
                {t("portal.linescore.colRuns")}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            <tr>
              <th scope="row" className="px-2 py-1 text-left font-display text-title-md uppercase text-ink">
                {away}
              </th>
              {line.innings.map((inning) => (
                <td key={inning.inning} className="px-1 py-1 text-ink">
                  {runs(inning.away)}
                </td>
              ))}
              <td className="bg-raised px-2 py-1 font-extrabold text-ink">{total("away")}</td>
            </tr>
            <tr>
              <th scope="row" className="px-2 py-1 text-left font-display text-title-md uppercase text-accent">
                {home}
              </th>
              {line.innings.map((inning) => (
                <td key={inning.inning} className="px-1 py-1 text-ink">
                  {runs(inning.home)}
                </td>
              ))}
              <td className="bg-raised px-2 py-1 font-extrabold text-accent">{total("home")}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </>
  );
}
