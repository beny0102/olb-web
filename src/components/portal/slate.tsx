import Link from "next/link";
import {
  eventDetail,
  eventTitle,
  formatScheduledStart,
  outsLabel,
  suspendedTitle,
} from "@/lib/format";
import {
  coverageLabel,
  gameStatus,
  isSummaryGame,
  lastClosedInning,
  lastEvent,
  orderSlate,
  scoreLabel,
  scoreOf,
  shortGameId,
  summaryNote,
  teamAbbr,
  type PortalGame,
} from "@/lib/league";
import { LOCALE_TAG } from "@/lib/i18n/config";
import type { Translate } from "@/lib/i18n/types";
import { getI18n } from "@/lib/i18n/server";
import { Arrow, InningMark, SectionHeader, StatusBadge } from "./primitives";

const SLATE_LIMIT = 4;

function accentFor(entry: PortalGame): string {
  return gameStatus(entry) === "live" ? "border-t-accent" : "border-t-band";
}

function SlateCard({ entry, t, localeTag }: { entry: PortalGame; t: Translate; localeTag: string }) {
  const state = entry.state;
  const event = lastEvent(entry);
  const scheduled = gameStatus(entry) === "scheduled";
  const summary = isSummaryGame(entry);
  const score = scoreOf(entry);
  const start = formatScheduledStart(entry.game.scheduledStart, localeTag);
  const venue = entry.game.venue?.trim() || null;
  const suspended =
    state?.status === "suspended" ? (suspendedTitle(event, t) ?? t("portal.status.suspended")) : null;

  return (
    <Link
      href={`/games/${entry.game.id}`}
      className={`group flex flex-col border border-line-strong border-t-4 bg-raised p-4 transition-colors hover:border-band ${accentFor(entry)}`}
    >
      <div className="mb-3 flex items-center justify-between gap-2 border-b border-line pb-2">
        <span className="font-label-caps text-label-caps uppercase text-accent">
          {t("portal.common.game", { id: shortGameId(entry.game.id) })}
        </span>
        <StatusBadge status={gameStatus(entry)} label={t(`portal.status.${gameStatus(entry)}`)} />
      </div>

      <div className="flex items-baseline justify-between gap-2">
        <div className="min-w-0">
          <span className="block font-display text-headline-sm uppercase text-ink">
            {teamAbbr(entry.game.awayTeam)} @ {teamAbbr(entry.game.homeTeam)}
          </span>
          <span className="mt-1 block truncate font-body text-body-sm uppercase text-ink-muted">
            {entry.game.awayTeam} vs {entry.game.homeTeam} · {shortGameId(entry.game.id)}
          </span>
        </div>
        {scheduled ? (
          <span className="shrink-0 text-right font-display text-title-md uppercase text-ink">
            {start ?? t("portal.common.tbd")}
          </span>
        ) : (
          <span className="shrink-0 font-display text-tabular-stats text-ink-muted">
            {score ? `${score.away}–${score.home}` : "—"}
          </span>
        )}
      </div>

      <div className="mt-3 space-y-2 border-t border-line pt-2">
        <div className="flex items-center justify-between gap-2 font-label-caps text-label-caps uppercase">
          <span className="text-ink-muted">{t("portal.common.status")}</span>
          <span className="text-ink">
            {summary ? (
              <span>{t("portal.slate.finalCoverage", { coverage: coverageLabel(entry, t) })}</span>
            ) : (
              <>
                <InningMark state={state} closedInning={lastClosedInning(entry.events)} t={t} />
                {state && state.status !== "scheduled" && state.status !== "final"
                  ? ` · ${outsLabel(state.outs, t)}`
                  : ""}
              </>
            )}
          </span>
        </div>
        {scheduled ? (
          <div className="flex items-start justify-between gap-2 font-label-caps text-label-caps uppercase">
            <span className="shrink-0 text-ink-muted">{t("portal.common.venue")}</span>
            <span className="text-right text-ink">{venue ?? t("portal.common.tbd")}</span>
          </div>
        ) : null}
        <div className="flex items-start justify-between gap-2 font-label-caps text-label-caps uppercase">
          <span className="shrink-0 text-ink-muted">{t("portal.common.lastEvent")}</span>
          <span className="text-right text-ink">
            {summary
              ? summaryNote(t)
              : suspended ?? (event ? eventTitle(event, t) : t("portal.common.noEvents"))}
            {summary || suspended
              ? ""
              : event
                ? ` · ${eventDetail(event, t) ?? t("portal.slate.seq", { seq: event.seq })}`
                : ""}
          </span>
        </div>
      </div>

      <span className="mt-4 flex items-center justify-between border-t border-line pt-2 font-label-caps text-label-caps uppercase text-ink group-hover:text-accent">
        <span>{scoreLabel(entry)}</span>
        <span className="inline-flex items-center gap-1">
          {t("portal.common.record")} <Arrow />
        </span>
      </span>
    </Link>
  );
}

export async function PortalSlate({ games }: { games: readonly PortalGame[] }) {
  const { locale, t } = await getI18n();
  const slate = orderSlate(games).slice(0, SLATE_LIMIT);
  const hasScheduled = games.some((entry) => gameStatus(entry) === "scheduled");

  if (!hasScheduled && games.length <= SLATE_LIMIT) return null;

  return (
    <section
      id="jornada"
      aria-labelledby="jornada-title"
      className="scroll-mt-24 border-y border-line bg-surface-low py-8"
    >
      <div className="mx-auto w-full max-w-[1440px] px-4 md:px-8">
        <SectionHeader
          id="jornada-title"
          kicker={t("portal.slate.kicker")}
          title={t("portal.slate.title")}
          action={
            <div className="flex flex-wrap items-center gap-2">
              <span className="bg-band px-2 py-1 font-label-caps text-label-caps uppercase text-band-ink">
                {hasScheduled ? t("portal.slate.scheduled") : t("portal.slate.latest")}
              </span>
              <Link
                href="#registro"
                className="border border-line-strong px-2 py-1 font-label-caps text-label-caps uppercase text-ink-muted transition-colors hover:border-band hover:text-ink"
              >
                {t("portal.slate.fullRecord")} <Arrow />
              </Link>
            </div>
          }
        />

        {slate.length === 0 ? (
          <p className="font-body text-body-sm text-ink-muted">
            {t("portal.slate.noRecordedGames")}
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
            {slate.map((entry) => (
              <SlateCard key={entry.game.id} entry={entry} t={t} localeTag={LOCALE_TAG[locale]} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
