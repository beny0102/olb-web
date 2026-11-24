import Link from "next/link";
import {
  callLabel,
  eventDetail,
  eventTitle,
  formatScheduledStart,
  formatTime,
  inningLabel,
  outsLabel,
  sourceLabel,
} from "@/lib/format";
import {
  coverageLabel,
  gameStatus,
  isSummaryGame,
  lastClosedInning,
  lastEvent,
  lastPitch,
  scoreOf,
  summaryNote,
  teamAbbr,
  type PortalGame,
} from "@/lib/league";
import type { GameStatus } from "@/lib/types";
import { LOCALE_TAG } from "@/lib/i18n/config";
import type { Translate } from "@/lib/i18n/types";
import { getI18n } from "@/lib/i18n/server";
import { Arrow, StatusBadge } from "./primitives";

function baseLabel(entry: PortalGame, t: Translate): string {
  const bases = entry.state?.bases;
  if (!bases) return t("portal.rail.noBaseState");
  const occupied: string[] = [];
  if (bases.first) occupied.push(t("portal.rail.baseFirst"));
  if (bases.second) occupied.push(t("portal.rail.baseSecond"));
  if (bases.third) occupied.push(t("portal.rail.baseThird"));
  return occupied.length > 0
    ? t("portal.rail.bases", { bases: occupied.join(", ") })
    : t("portal.rail.basesEmpty");
}

function railSuffix(status: GameStatus, entry: PortalGame, t: Translate): string {
  if (isSummaryGame(entry)) {
    return t("portal.slate.finalCoverage", { coverage: coverageLabel(entry, t) });
  }
  const state = entry.state;
  switch (status) {
    case "live":
      return state
        ? `${inningLabel(state, t)} · ${outsLabel(state.outs, t)}`
        : t("portal.rail.noPlays");
    case "final": {
      const inning = lastClosedInning(entry.events) ?? state?.inning;
      if (inning == null) return t("portal.rail.final");
      return inning === 1
        ? t("portal.rail.finalOne", { count: inning })
        : t("portal.rail.finalOther", { count: inning });
    }
    case "suspended":
      return t("portal.status.suspended");
    case "scheduled":
      return t("portal.inning.scheduled");
    default:
      return t("portal.status.forfeit");
  }
}

function syntheticPoint(pitchNo: number): { x: number; y: number } {
  const seed = pitchNo * 37 + 11;
  return {
    x: 58 + (seed % 84),
    y: 42 + ((seed * 7) % 96),
  };
}

function StrikeZone({
  pitchNo,
  label,
  synthetic,
  noVision,
}: {
  pitchNo: number | null;
  label: string;
  synthetic: string;
  noVision: string;
}) {
  const point = syntheticPoint(pitchNo ?? 1);
  return (
    <div className="relative flex h-56 w-full items-center justify-center overflow-hidden border border-line bg-surface-low p-4">
      <svg viewBox="0 0 200 200" className="h-full w-full max-w-[190px]" role="img" aria-label={label}>
        <rect x="50" y="30" width="100" height="120" fill="none" stroke="currentColor" className="text-band" strokeWidth="2" />
        <line x1="50" x2="150" y1="70" y2="70" stroke="currentColor" strokeDasharray="2 2" className="text-line-strong" />
        <line x1="50" x2="150" y1="110" y2="110" stroke="currentColor" strokeDasharray="2 2" className="text-line-strong" />
        <line x1="83.3" x2="83.3" y1="30" y2="150" stroke="currentColor" strokeDasharray="2 2" className="text-line-strong" />
        <line x1="116.6" x2="116.6" y1="30" y2="150" stroke="currentColor" strokeDasharray="2 2" className="text-line-strong" />
        <polygon points="50,175 150,175 150,185 100,195 50,185" className="fill-line-strong" opacity="0.5" />
        <line
          x1="100"
          y1="190"
          x2={point.x}
          y2={point.y}
          stroke="currentColor"
          strokeDasharray="4 3"
          strokeWidth="1.5"
          className="text-accent"
        />
        <circle cx={point.x} cy={point.y} r="7" className="fill-accent" />
        <circle cx={point.x} cy={point.y} r="11" fill="none" stroke="currentColor" strokeWidth="1" className="text-accent" opacity="0.4" />
      </svg>
      <span className="absolute bottom-2 right-2 bg-accent px-1.5 py-1 text-right text-band-ink">
        <span className="block font-label-caps text-label-caps uppercase">
          {synthetic}
        </span>
        <span className="block font-label-caps text-label-caps uppercase text-band-ink/80">
          {noVision}
        </span>
      </span>
    </div>
  );
}

export async function PortalGameRail({ entry }: { entry: PortalGame }) {
  const { locale, t } = await getI18n();
  const status = gameStatus(entry);
  const state = entry.state;
  const summary = isSummaryGame(entry);
  const score = scoreOf(entry);
  const pitch = lastPitch(entry);
  const event = lastEvent(entry);
  const pitchLabel =
    pitch && pitch.type === "pitch"
      ? t("portal.rail.pitch", {
          pitch: pitch.payload.pitchNo,
          call: callLabel(pitch.payload.call, t),
        })
      : t("portal.rail.noPitches");
  const pitchNo = pitch && pitch.type === "pitch" ? pitch.payload.pitchNo : null;
  const pitchType = pitch && pitch.type === "pitch" ? pitch.payload.pitchType : undefined;

  return (
    <aside
      aria-label={t("portal.rail.label")}
      className="flex h-full flex-col overflow-hidden border border-line-strong bg-raised"
    >
      <div
        className={`flex items-center justify-between gap-2 px-3 py-2 text-band-ink ${status === "live" ? "bg-accent" : "bg-band"}`}
      >
        <span className="font-label-caps text-label-caps uppercase">
          {status === "live" ? t("portal.rail.live") : t("portal.rail.record")}
        </span>
        <span className="font-label-caps text-label-caps uppercase">
          {railSuffix(status, entry, t)}
        </span>
      </div>

      <div className="border-b border-line bg-surface-low p-3">
        <div className="flex items-center justify-between gap-2 text-center">
          <div className="flex-1">
            <span className="block font-display text-title-md uppercase text-ink-muted">
              {teamAbbr(entry.game.awayTeam)}
            </span>
            <span className="mt-1 block font-display text-headline-md text-ink">
              {score ? score.away : "—"}
            </span>
          </div>
          <div className="flex flex-col items-center gap-1 px-2">
            <StatusBadge
              status={status}
              label={t(`portal.status.${status}`)}
              suffix={
                !summary && state && state.status !== "scheduled"
                  ? String(
                      state.status === "final"
                        ? (lastClosedInning(entry.events) ?? state.inning)
                        : state.inning,
                    )
                  : null
              }
            />
            <span className="font-label-caps text-label-caps uppercase text-ink-muted">
              {entry.game.homeTeam}
            </span>
          </div>
          <div className="flex-1">
            <span className="block font-display text-title-md uppercase text-accent">
              {teamAbbr(entry.game.homeTeam)}
            </span>
            <span className="mt-1 block font-display text-headline-md text-accent">
              {score ? score.home : "—"}
            </span>
          </div>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-3">
        {summary ? (
          <div className="border-l-4 border-accent bg-surface-low p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-label-caps text-label-caps uppercase text-accent">
                {t("portal.common.finalResult")}
              </span>
              <span className="font-label-caps text-label-caps uppercase text-ink-muted">
                {coverageLabel(entry, t)}
              </span>
            </div>
            <p className="mt-1 font-display text-title-lg uppercase text-ink">
              {teamAbbr(entry.game.awayTeam)} {score ? score.away : "—"}–
              {score ? score.home : "—"} {teamAbbr(entry.game.homeTeam)}
            </p>
            <p className="mt-2 border-t border-line pt-2 font-body text-body-sm text-ink-muted">
              {summaryNote(t)}
            </p>
          </div>
        ) : null}

        {!summary && status === "live" ? (
          <>
            <div className="flex items-center justify-between gap-2">
              <span className="font-label-caps text-label-caps uppercase text-ink">
                {t("portal.rail.strikeZone")}
              </span>
              <span className="font-label-caps text-label-caps uppercase text-ink-muted">
                {pitchLabel}
              </span>
            </div>

            <StrikeZone
              pitchNo={pitchNo}
              label={t("portal.rail.strikeZoneLabel", {
                pitch: pitchNo ?? t("portal.rail.noPitchRecord"),
              })}
              synthetic={t("portal.rail.synthetic")}
              noVision={t("portal.rail.noVision")}
            />

            <dl className="grid grid-cols-2 gap-2">
              <div className="border-l-2 border-line-strong bg-surface-low p-2">
                <dt className="font-label-caps text-label-caps uppercase text-ink-muted">
                  {t("portal.common.count")}
                </dt>
                <dd className="font-display text-title-lg text-ink">
                  {state ? `${state.count.balls}-${state.count.strikes}` : "—"}
                </dd>
              </div>
              <div className="border-l-2 border-accent bg-surface-low p-2">
                <dt className="font-label-caps text-label-caps uppercase text-ink-muted">
                  {t("portal.common.outs")}
                </dt>
                <dd className="font-display text-title-lg text-ink">
                  {state ? outsLabel(state.outs, t) : "—"}
                </dd>
              </div>
              <div className="col-span-2 border-l-2 border-line-strong bg-surface-low p-2">
                <dt className="font-label-caps text-label-caps uppercase text-ink-muted">
                  {t("portal.common.bases")}
                </dt>
                <dd className="font-body text-body-sm font-semibold text-ink">{baseLabel(entry, t)}</dd>
              </div>
            </dl>
          </>
        ) : null}

        {!summary && (status === "final" || status === "forfeit") ? (
          <div className="border-l-4 border-band bg-surface-low p-3">
            <span className="block font-label-caps text-label-caps uppercase text-accent">
              {t("portal.common.finalResult")}
            </span>
            <p className="mt-1 font-display text-title-lg uppercase text-ink">
              {teamAbbr(entry.game.awayTeam)} {score ? score.away : "—"}–
              {score ? score.home : "—"} {teamAbbr(entry.game.homeTeam)}
            </p>
            <dl className="mt-2 flex items-baseline justify-between gap-2 border-t border-line pt-2">
              <dt className="font-label-caps text-label-caps uppercase text-ink-muted">
                {t("portal.common.innings")}
              </dt>
              <dd className="font-display text-title-lg text-ink">
                {lastClosedInning(entry.events) ?? state?.inning ?? "—"}
              </dd>
            </dl>
          </div>
        ) : null}

        {!summary && status === "scheduled" ? (
          <dl className="grid gap-2">
            <div className="border-l-2 border-line-strong bg-surface-low p-2">
              <dt className="font-label-caps text-label-caps uppercase text-ink-muted">
                {t("portal.common.start")}
              </dt>
              <dd className="font-body text-body-sm font-semibold text-ink">
                {formatScheduledStart(entry.game.scheduledStart, LOCALE_TAG[locale]) ??
                  t("portal.common.tbd")}
              </dd>
            </div>
            <div className="border-l-2 border-line-strong bg-surface-low p-2">
              <dt className="font-label-caps text-label-caps uppercase text-ink-muted">
                {t("portal.common.venue")}
              </dt>
              <dd className="font-body text-body-sm font-semibold text-ink">
                {entry.game.venue ?? t("portal.common.tbd")}
              </dd>
            </div>
          </dl>
        ) : null}

        <div className="border-t border-line pt-2">
          <span className="font-label-caps text-label-caps uppercase text-ink-muted">
            {t("portal.common.lastEvent")}
          </span>
          {summary ? (
            <p className="mt-0.5 font-body text-body-sm text-ink-muted">{summaryNote(t)}</p>
          ) : (
            <>
              <p className="mt-0.5 font-display text-title-lg uppercase text-ink">
                {event ? eventTitle(event, t) : t("portal.common.noEventsRecorded")}
              </p>
              {event ? (
                <p className="mt-0.5 font-body text-body-sm text-ink-muted">
                  {eventDetail(event, t) ?? t("portal.common.sequence", { seq: event.seq })} ·{" "}
                  {formatTime(event.occurredAt, LOCALE_TAG[locale])} · {sourceLabel(event.source, t)}
                </p>
              ) : null}
              {pitchType ? (
                <p className="mt-0.5 font-body text-body-sm text-ink-muted">
                  {t("portal.rail.pitchType", { type: pitchType })}
                </p>
              ) : null}
            </>
          )}
        </div>

        <Link
          href={`/games/${entry.game.id}`}
          className="mt-auto inline-flex w-full items-center justify-center gap-2 border-b-2 border-transparent bg-band px-6 py-3 font-body text-[12px] font-bold uppercase tracking-[0.08em] text-band-ink transition-colors hover:border-accent"
        >
          {t("portal.rail.fullRecord")} <Arrow />
        </Link>
      </div>
    </aside>
  );
}
