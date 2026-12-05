import Link from "next/link";
import { callLabel, eventDetail, eventTitle } from "@/lib/format";
import {
  coverageLabel,
  gameHeadline,
  gameStatus,
  isSummaryGame,
  lastBallInPlay,
  lastClosedInning,
  lastEvent,
  lastPitch,
  scoreOf,
  shortGameId,
  summaryNote,
  teamAbbr,
  type PortalGame,
} from "@/lib/league";
import type { Translate } from "@/lib/i18n/types";
import { getI18n } from "@/lib/i18n/server";
import { displayFreeText, isRedactedText } from "@/lib/privacy";
import { PortalGameRail } from "./game-rail";
import { PortalLinescore } from "./linescore";
import { Arrow, InningMark, StatusBadge } from "./primitives";

function FieldMark() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 800 460"
      preserveAspectRatio="xMidYMid slice"
      className="absolute inset-0 h-full w-full opacity-40"
    >
      <g fill="none" stroke="currentColor" strokeWidth="1.5" className="text-band-ink">
        <path d="M 400 430 L 100 180 L 400 40 L 700 180 Z" />
        <path d="M 400 390 L 400 300" />
        <circle cx="400" cy="300" r="8" />
        <path d="M 100 180 A 330 330 0 0 0 700 180" />
        <path d="M 170 180 L 400 320 L 630 180" opacity="0.5" />
        <path d="M 40 460 L 400 430 L 760 460" opacity="0.6" />
      </g>
    </svg>
  );
}

function Telem({ entry, t }: { entry: PortalGame; t: Translate }) {
  if (isSummaryGame(entry)) {
    const score = scoreOf(entry);
    return (
      <div className="max-w-xs border-l-4 border-accent bg-band/95 p-3 text-band-ink shadow-overlay">
        <div className="mb-2 flex items-center justify-between gap-2 border-b border-band-ink/20 pb-1">
          <span className="font-label-caps text-label-caps uppercase text-gold">
            {t("portal.featured.officialResult")}
          </span>
          <StatusBadge status={gameStatus(entry)} label={t(`portal.status.${gameStatus(entry)}`)} />
        </div>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-2">
          <div>
            <dt className="font-label-caps text-label-caps uppercase text-band-muted">
              {t("portal.featured.score")}
            </dt>
            <dd className="font-display text-title-lg">
              {score ? `${score.away}–${score.home}` : "—"}
            </dd>
          </div>
          <div>
            <dt className="font-label-caps text-label-caps uppercase text-band-muted">
              {t("portal.featured.coverage")}
            </dt>
            <dd className="font-display text-title-lg uppercase">{coverageLabel(entry, t)}</dd>
          </div>
        </dl>
        <p className="mt-2 border-t border-band-ink/20 pt-1 font-body text-body-sm text-band-muted">
          {summaryNote(t)}
        </p>
      </div>
    );
  }

  const state = entry.state;
  const pitch = lastPitch(entry);
  const scoring = state !== null && state.status !== "scheduled";

  return (
    <div className="max-w-xs border-l-4 border-accent bg-band/95 p-3 text-band-ink shadow-overlay">
      <div className="mb-2 flex items-center justify-between gap-2 border-b border-band-ink/20 pb-1">
        <span className="font-label-caps text-label-caps uppercase text-gold">
          {t("portal.featured.telemetry")}
        </span>
        <StatusBadge status={gameStatus(entry)} label={t(`portal.status.${gameStatus(entry)}`)} />
      </div>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-2">
        <div>
          <dt className="font-label-caps text-label-caps uppercase text-band-muted">
            {t("portal.featured.score")}
          </dt>
          <dd className="font-display text-title-lg">
            {scoring && state ? `${state.score.away}–${state.score.home}` : "—"}
          </dd>
        </div>
        <div>
          <dt className="font-label-caps text-label-caps uppercase text-band-muted">
            {t("portal.featured.inning")}
          </dt>
          <dd className="font-display text-title-lg uppercase">
            <InningMark state={state} closedInning={lastClosedInning(entry.events)} t={t} />
          </dd>
        </div>
        <div>
          <dt className="font-label-caps text-label-caps uppercase text-band-muted">
            {t("portal.featured.count")}
          </dt>
          <dd className="font-display text-title-lg">
            {state && (state.status === "live" || state.status === "suspended")
              ? `${state.count.balls}-${state.count.strikes}`
              : "—"}
          </dd>
        </div>
        <div>
          <dt className="font-label-caps text-label-caps uppercase text-band-muted">
            {t("portal.featured.lastPitch")}
          </dt>
          <dd className="font-body text-body-sm font-semibold">
            {pitch && pitch.type === "pitch"
              ? `#${pitch.payload.pitchNo} · ${callLabel(pitch.payload.call, t)}`
              : t("portal.featured.noRecord")}
          </dd>
        </div>
      </dl>
    </div>
  );
}

export async function PortalFeaturedGame({ entry }: { entry: PortalGame | null }) {
  const { t } = await getI18n();
  if (!entry) {
    return (
      <section className="mx-auto w-full max-w-[1440px] px-4 py-8 md:px-8">
        <div className="border border-line-strong bg-raised p-8 text-center">
          <p className="font-label-caps text-label-caps uppercase text-accent">
            {t("portal.featured.kicker")}
          </p>
          <h2 className="mt-2 font-display text-headline-md uppercase text-ink">
            {t("portal.featured.emptyTitle")}
          </h2>
          <p className="mx-auto mt-2 max-w-md font-body text-body-sm text-ink-muted">
            {t("portal.featured.emptyBodyLead")}{" "}
            <span className="font-mono">olb-api</span>
            {t("portal.featured.emptyBodyTail")}
          </p>
        </div>
      </section>
    );
  }

  const play = lastBallInPlay(entry);
  const event = lastEvent(entry);
  const summary = isSummaryGame(entry);
  const headline = gameHeadline(entry, t);
  const privateHeadline =
    play?.type === "ball_in_play" && isRedactedText(play.payload.description);

  return (
    <section className="mx-auto w-full max-w-[1440px] px-4 py-8 md:px-8">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <article className="flex flex-col overflow-hidden border border-line-strong bg-raised lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-accent bg-band px-4 py-2 text-band-ink">
            <div className="flex items-center gap-3">
              <span className="bg-accent px-2 py-1 font-label-caps text-label-caps uppercase">
                {t("portal.featured.dispatch")}
              </span>
              <span className="font-label-caps text-label-caps uppercase text-band-muted">
                {t("portal.cards.gameLabel", { id: shortGameId(entry.game.id) })}
              </span>
            </div>
            <span className="font-label-caps text-label-caps uppercase text-gold">
              {t("portal.featured.recordLine")}
            </span>
          </div>

          <div className="relative min-h-[360px] overflow-hidden bg-band text-band-ink sm:min-h-[420px]">
            <div className="field-mark absolute inset-0" />
            <FieldMark />
            <div className="absolute inset-0 bg-gradient-to-t from-band via-band/70 to-band/10" />

            <div className="absolute left-4 top-4">
              <Telem entry={entry} t={t} />
            </div>

            <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <StatusBadge
                  status={gameStatus(entry)}
                  label={t(`portal.status.${gameStatus(entry)}`)}
                />
                <span className="font-label-caps text-label-caps uppercase text-band-muted">
                  {teamAbbr(entry.game.awayTeam)} @ {teamAbbr(entry.game.homeTeam)} ·{" "}
                  {entry.game.awayTeam} vs {entry.game.homeTeam}
                </span>
              </div>
              <h1
                className={`max-w-3xl font-display text-headline-lg-mobile uppercase sm:text-headline-lg ${
                  privateHeadline ? "text-band-muted" : ""
                }`}
              >
                {headline}
              </h1>
            </div>
          </div>

          <div className="flex flex-1 flex-col gap-4 p-4 sm:p-5">
            <PortalLinescore entry={entry} />

            <div className="border-l-4 border-band bg-surface-low p-3">
              <span className="block font-label-caps text-label-caps uppercase text-accent">
                {summary ? t("portal.featured.coverageGame") : t("portal.featured.lastPlay")}
              </span>
              <p
                className={`mt-1 font-body text-body-md ${
                  play && play.type === "ball_in_play" && isRedactedText(play.payload.description)
                    ? "text-ink-muted"
                    : "text-ink"
                }`}
              >
                {summary
                  ? summaryNote(t)
                  : play && play.type === "ball_in_play"
                    ? displayFreeText(play.payload.description, t) ||
                      t("portal.featured.code", { code: play.payload.code })
                    : t("portal.featured.noPlays")}
              </p>
              {!summary && play && play.type === "ball_in_play" ? (
                <p className="mt-1 font-body text-body-sm text-ink-muted">
                  {eventDetail(play, t) ?? t("portal.featured.code", { code: play.payload.code })} ·{" "}
                  {t("portal.featured.sequence", { seq: play.seq })}
                </p>
              ) : null}
            </div>

            <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={`/games/${entry.game.id}`}
                  className="inline-flex items-center gap-2 border-b-2 border-transparent bg-band px-6 py-3 font-body text-[12px] font-bold uppercase tracking-[0.08em] text-band-ink transition-colors hover:border-accent"
                >
                  {t("portal.featured.officialRecord")} <Arrow />
                </Link>
                <a
                  href="https://github.com/beny0102/olb-contract"
                  rel="noreferrer"
                  target="_blank"
                  className="inline-flex items-center gap-2 border border-band bg-transparent px-6 py-3 font-body text-[12px] font-bold uppercase tracking-[0.08em] text-band transition-colors hover:bg-band hover:text-band-ink"
                >
                  {t("portal.featured.contractLink")}
                </a>
              </div>
              <span className="font-label-caps text-label-caps uppercase text-ink-muted">
                {summary
                  ? t("portal.featured.footerSummary", { coverage: coverageLabel(entry, t) })
                  : event
                    ? t("portal.featured.footerEvent", {
                        title: eventTitle(event, t),
                        count: entry.events.length,
                      })
                    : t("portal.featured.footerNoEvents")}
              </span>
            </div>
          </div>
        </article>

        <div className="lg:col-span-4">
          <PortalGameRail entry={entry} />
        </div>
      </div>
    </section>
  );
}
