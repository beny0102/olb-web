import Link from "next/link";
import { eventDetail, eventTitle } from "@/lib/format";
import {
  coverageLabel,
  gameStatus,
  isSummaryGame,
  lastClosedInning,
  lastEvent,
  ledgerGames,
  ledgerScore,
  shortGameId,
  summaryNote,
  teamAbbr,
  type PortalGame,
} from "@/lib/league";
import type { Translate } from "@/lib/i18n/types";
import { getI18n } from "@/lib/i18n/server";
import { Arrow, InningMark, SectionHeader, StatusBadge } from "./primitives";

function LedgerRow({ entry, t }: { entry: PortalGame; t: Translate }) {
  const event = lastEvent(entry);
  const state = entry.state;
  const summary = isSummaryGame(entry);
  const suspended = gameStatus(entry) === "suspended";

  return (
    <tr className="border-b border-line bg-raised transition-colors even:bg-table-alt hover:bg-surface-low">
      <td className="px-3 py-3">
        <div className="font-display text-title-lg uppercase text-ink">
          {teamAbbr(entry.game.awayTeam)} @ {teamAbbr(entry.game.homeTeam)}
        </div>
        <div className="mt-0.5 font-body text-body-sm uppercase text-ink-muted">
          {entry.game.awayTeam} vs {entry.game.homeTeam} · {shortGameId(entry.game.id)}
        </div>
      </td>
      <td className="px-3 py-3">
        <StatusBadge status={gameStatus(entry)} label={t(`portal.status.${gameStatus(entry)}`)} />
      </td>
      <td className="px-3 py-3 font-display text-tabular-stats text-ink">
        {ledgerScore(entry)}
      </td>
      <td className="px-3 py-3 font-body text-body-sm text-ink-muted">
        {summary ? (
          <span>{t("portal.slate.finalCoverage", { coverage: coverageLabel(entry, t) })}</span>
        ) : (
          <>
            <InningMark state={state} closedInning={lastClosedInning(entry.events)} t={t} />
            {state && state.status !== "scheduled" && state.status !== "final" && state.status !== "suspended"
              ? ` · ${state.count.balls}-${state.count.strikes}`
              : ""}
          </>
        )}
      </td>
      <td className="max-w-[22rem] px-3 py-3">
        <div className="font-body text-body-sm font-semibold text-ink">
          {summary
            ? t("portal.common.officialResult")
            : suspended
              ? t("portal.status.suspended")
              : event
                ? eventTitle(event, t)
                : t("portal.common.noEvents")}
        </div>
        <div className="mt-0.5 font-body text-body-sm text-ink-muted">
          {summary
            ? summaryNote(t)
            : event
              ? (eventDetail(event, t) ?? t("portal.common.sequence", { seq: event.seq }))
              : "—"}
        </div>
      </td>
      <td className="px-3 py-3 text-right">
        <Link
          href={`/games/${entry.game.id}`}
          className="inline-flex items-center gap-1 font-label-caps text-label-caps uppercase text-accent hover:text-band"
        >
          {t("portal.ledger.open")} <Arrow />
        </Link>
      </td>
    </tr>
  );
}

export async function PortalLedger({ games }: { games: readonly PortalGame[] }) {
  const { t } = await getI18n();
  const rows = ledgerGames(games);

  return (
    <section id="registro" aria-labelledby="registro-title" className="scroll-mt-24 py-8">
      <div className="mx-auto w-full max-w-[1440px] px-4 md:px-8">
        <SectionHeader
          id="registro-title"
          kicker={t("portal.ledger.kicker")}
          title={t("portal.ledger.title")}
          action={
            <span className="font-label-caps text-label-caps uppercase text-ink-muted">
              {rows.length === 1
                ? t("portal.ledger.countOne")
                : t("portal.ledger.countMany", { count: rows.length })}
            </span>
          }
        />
        <p className="mb-3 max-w-3xl font-body text-body-sm text-ink-muted">
          {t("portal.ledger.description")}
        </p>

        {rows.length === 0 ? (
          <p className="font-body text-body-sm text-ink-muted">{t("portal.ledger.empty")}</p>
        ) : (
          <>
            <p className="mb-2 font-label-caps text-label-caps uppercase text-ink-muted md:hidden">
              {t("portal.common.mobileTableHint")}
            </p>
            <div className="overflow-x-auto border border-line-strong bg-raised">
              <table className="w-full min-w-[52rem] border-collapse text-left">
                <caption className="sr-only">{t("portal.ledger.caption")}</caption>
                <thead>
                  <tr className="border-b-2 border-band bg-table-head font-label-caps text-label-caps uppercase text-ink-muted">
                    <th scope="col" className="px-3 py-2">
                      {t("portal.ledger.colGame")}
                    </th>
                    <th scope="col" className="px-3 py-2">
                      {t("portal.ledger.colStatus")}
                    </th>
                    <th scope="col" className="px-3 py-2">
                      {t("portal.ledger.colScore")}
                    </th>
                    <th scope="col" className="px-3 py-2">
                      {t("portal.ledger.colInning")}
                    </th>
                    <th scope="col" className="px-3 py-2">
                      {t("portal.ledger.colLastEvent")}
                    </th>
                    <th scope="col" className="px-3 py-2 text-right">
                      {t("portal.ledger.colRecord")}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((entry) => (
                    <LedgerRow key={entry.game.id} entry={entry} t={t} />
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
