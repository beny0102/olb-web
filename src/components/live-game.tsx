"use client";

import { initialState } from "@olb/contract/domain";
import { useEffect, useMemo, useRef, useState } from "react";
import { useI18n } from "@/components/i18n-provider";
import { BoxScorePanel } from "@/components/box-score";
import { EventFeed } from "@/components/event-feed";
import { PitchViewer } from "@/components/pitch-viewer";
import { Scoreboard } from "@/components/scoreboard";
import {
  clientBoxScore,
  clientEventRange,
  clientState,
  gameStreamUrl,
} from "@/lib/client-api";
import { formatScheduledStart } from "@/lib/format";
import { LOCALE_TAG } from "@/lib/i18n/config";
import {
  mergeEvents,
  parseStreamMessage,
  shouldApplyState,
  SseConnection,
  streamCursor,
} from "@/lib/live-stream";
import { isKnownEvent } from "@/lib/scorer/event";
import type { Translate } from "@/lib/i18n/types";
import type { AnyEvent, BoxScore, GameRecord, GameState } from "@/lib/types";

type Connection = "stream" | "polling" | "offline" | "demo";

/** Fills the additive domain fields a state read or stream frame may omit. */
function withDomainState(next: GameState): GameState {
  return {
    ...initialState,
    ...next,
    lineups: next.lineups ?? null,
    batter: next.batter ?? null,
    pitcher: next.pitcher ?? null,
    pitchCounts: next.pitchCounts ?? {},
    rules: next.rules ?? null,
  };
}
type ViewerPhase = Connection | "final" | "scheduled";

const VIEWER_KEY: Record<ViewerPhase, string> = {
  stream: "portal.live.stream",
  polling: "portal.live.polling",
  offline: "portal.live.offline",
  demo: "portal.live.demo",
  final: "portal.live.final",
  scheduled: "portal.live.scheduled",
};

const VIEWER_MARK: Record<ViewerPhase, string> = {
  stream: "bg-accent",
  polling: "bg-accent",
  offline: "bg-accent",
  demo: "bg-ink-muted",
  final: "bg-ink-muted",
  scheduled: "bg-ink-muted",
};

function ScheduledGame({
  game,
  t,
  localeTag,
}: {
  game: GameRecord;
  t: Translate;
  localeTag: string;
}) {
  const start = formatScheduledStart(game.scheduledStart, localeTag);
  const venue = game.venue?.trim() || null;

  return (
    <section
      className="border border-line-strong bg-raised"
      aria-label={t("portal.live.scheduledLabel")}
    >
      <header className="border-b-4 border-band bg-band px-6 py-4 text-band-ink">
        <p className="font-label-caps text-label-caps uppercase text-band-muted">
          {t("portal.live.scheduledLabel")}
        </p>
        <h1 className="mt-1 font-display text-headline-sm uppercase text-band-ink sm:text-headline-md">
          {game.awayTeam} <span className="text-band-muted">vs</span> {game.homeTeam}
        </h1>
      </header>

      <div className="px-6 py-6 sm:px-8 sm:py-8">
        <p className="border-l-2 border-accent pl-3 font-body text-body-md font-semibold text-ink">
          {t("portal.live.notStarted")}
        </p>
        <p className="mt-1 max-w-xl pl-3 font-body text-body-sm leading-relaxed text-ink-muted">
          {t("portal.live.notStartedBody")}
        </p>

        <dl className="mt-6 grid gap-x-6 gap-y-3 border-t border-line pt-4 sm:grid-cols-2">
          <div>
            <dt className="font-label-caps text-label-caps uppercase text-ink-muted">
              {t("portal.common.start")}
            </dt>
            <dd className="mt-1 font-body text-body-md text-ink">
              {start ?? t("portal.common.tbd")}
            </dd>
          </div>
          <div>
            <dt className="font-label-caps text-label-caps uppercase text-ink-muted">
              {t("portal.common.venue")}
            </dt>
            <dd className="mt-1 font-body text-body-md text-ink">
              {venue ?? t("portal.common.tbd")}
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
}

export function LiveGame({
  game,
  initialState,
  initialEvents,
  initialBoxScore = null,
  demo = false,
}: {
  game: GameRecord;
  initialState: GameState;
  initialEvents: AnyEvent[];
  initialBoxScore?: BoxScore | null;
  demo?: boolean;
}) {
  const { locale, t } = useI18n();
  const localeTag = LOCALE_TAG[locale];
  const [state, setState] = useState<GameState>(initialState);
  const [events, setEvents] = useState<AnyEvent[]>(initialEvents);
  const [boxScore, setBoxScore] = useState<BoxScore | null>(initialBoxScore);
  const [connection, setConnection] = useState<Connection>(demo ? "demo" : "stream");
  const lastSeq = useRef(initialState.lastSeq);
  const eventsSeq = useRef(
    initialEvents.reduce((highest, event) => Math.max(highest, event.seq), -1),
  );
  const status = useRef(initialState.status);

  useEffect(() => {
    if (demo) return;

    let cancelled = false;
    let stream: SseConnection | null = null;
    let streamOpen = false;
    let pollTimer: number | null = null;
    let syncTimer: number | null = null;
    let polling = false;
    let eventsLoading = false;
    let syncPending = false;

    const loadBoxScore = async () => {
      try {
        const box = await clientBoxScore(game.id);
        if (!cancelled) setBoxScore(box);
      } catch {
        // The state read was good; keep the last box score rather than blanking it.
      }
    };

    const stopPolling = () => {
      polling = false;
      if (pollTimer !== null) {
        window.clearInterval(pollTimer);
        pollTimer = null;
      }
    };

    const scheduleSync = (delayMs: number) => {
      if (cancelled) return;
      if (syncTimer !== null) window.clearTimeout(syncTimer);
      syncTimer = window.setTimeout(() => {
        syncTimer = null;
        void syncEvents();
      }, delayMs);
    };

    const syncEvents = async (): Promise<void> => {
      if (cancelled) return;
      if (eventsLoading) {
        syncPending = true;
        return;
      }
      const target = lastSeq.current;
      if (target <= eventsSeq.current) return;

      eventsLoading = true;
      if (syncTimer !== null) {
        window.clearTimeout(syncTimer);
        syncTimer = null;
      }

      try {
        // Pages stop on a short page. The cursor only advances to the highest
        // seq actually received, so a truncated response cannot skip events.
        const page = await clientEventRange(game.id, eventsSeq.current + 1);
        if (cancelled) return;
        if (page.events.length > 0) {
          setEvents((previous) => mergeEvents(previous, page.events));
        }
        if (page.cursor !== null) {
          eventsSeq.current = Math.max(eventsSeq.current, page.cursor);
        }
        if (page.more) {
          syncPending = true;
        }
      } catch {
        // Keep the cursor behind so the retry re-reads the missed range.
        scheduleSync(3000);
      } finally {
        eventsLoading = false;
        if (cancelled) return;
        if (syncPending) {
          syncPending = false;
          scheduleSync(0);
        } else if (syncTimer === null && lastSeq.current > eventsSeq.current) {
          scheduleSync(1000);
        }
      }
    };

    const applyState = (
      next: GameState,
      channel: "stream" | "polling",
      cursor: number,
    ) => {
      const previousSeq = lastSeq.current;
      const previousStatus = status.current;
      if (!shouldApplyState(previousSeq, cursor)) return;
      const advanced = cursor > previousSeq;

      lastSeq.current = cursor;
      status.current = next.status;
      setState(withDomainState(next));
      // A poll that was already in flight when the stream opened must not
      // downgrade the badge back to "polling".
      if (!(channel === "polling" && streamOpen)) setConnection(channel);

      void syncEvents();
      if (advanced || next.status !== previousStatus) void loadBoxScore();
    };

    const poll = async () => {
      if (document.hidden) return;
      try {
        const snapshot = await clientState(game.id);
        if (!cancelled) applyState(snapshot, "polling", snapshot.lastSeq);
      } catch {
        if (!cancelled && !streamOpen) setConnection("offline");
      }
    };

    const startPolling = () => {
      if (polling || cancelled) return;
      polling = true;
      if (!streamOpen) setConnection("polling");
      void poll();
      pollTimer = window.setInterval(poll, 3000);
    };

    const startStream = () => {
      stream = new SseConnection({
        url: gameStreamUrl(game.id),
        createSource: (url) => new EventSource(url),
        onOpen: () => {
          if (cancelled) return;
          streamOpen = true;
          stopPolling();
          setConnection("stream");
        },
        onMessage: (data) => {
          if (cancelled) return;
          const parsed = parseStreamMessage(data);
          // Stream frames use the contract wire shape; the additive domain
          // fields are filled by `withDomainState` before rendering.
          if (parsed) {
            applyState(parsed.state as unknown as GameState, "stream", streamCursor(parsed));
          }
        },
        onError: () => {
          if (cancelled) return;
          streamOpen = false;
          startPolling();
        },
      });
      stream.start();
    };

    const onVisibility = () => {
      if (cancelled) return;
      stream?.handleVisibility();
      if (!document.hidden && !streamOpen) void poll();
    };
    document.addEventListener("visibilitychange", onVisibility);

    startStream();
    void syncEvents();

    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisibility);
      stream?.stop();
      stopPolling();
      if (syncTimer !== null) window.clearTimeout(syncTimer);
    };
  }, [game.id, demo]);

  const knownEvents = useMemo(() => events.filter(isKnownEvent), [events]);

  const lastPitch = useMemo(() => {
    for (let index = knownEvents.length - 1; index >= 0; index -= 1) {
      const event = knownEvents[index]!;
      if (event.type === "pitch") return event;
    }
    return null;
  }, [knownEvents]);

  const phase: ViewerPhase =
    connection === "demo" || connection === "offline"
      ? connection
      : state.status === "final" || state.status === "scheduled"
        ? state.status
        : connection;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-3">
        <span
          className={`inline-flex items-center gap-2 font-label-caps text-label-caps uppercase ${
            phase === "offline" ? "text-accent" : "text-ink-muted"
          }`}
        >
          <span
            className={`size-2 ${VIEWER_MARK[phase]} ${phase === "stream" ? "animate-pulse" : ""}`}
            aria-hidden="true"
          />
          {t(VIEWER_KEY[phase])}
        </span>
        <span className="font-label-caps text-label-caps uppercase text-ink-muted">
          {t("portal.live.seq", { seq: state.lastSeq })}
        </span>
      </div>

      {state.status === "scheduled" ? (
        <ScheduledGame game={game} t={t} localeTag={localeTag} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="flex min-w-0 flex-col gap-6">
            <Scoreboard game={game} state={state} demo={demo} />
            {boxScore && (state.status === "live" || state.status === "final") ? (
              <BoxScorePanel game={game} boxScore={boxScore} />
            ) : null}
            <EventFeed events={knownEvents} />
          </div>

          <div className="flex min-w-0 flex-col gap-6">
            <PitchViewer pitch={lastPitch} />

            <section
              className="border border-line-strong bg-raised p-5"
              aria-label={t("portal.live.detailsLabel")}
            >
              <h2 className="font-display text-title-md uppercase text-ink">
                {t("portal.live.details")}
              </h2>
              <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3">
                <div>
                  <dt className="font-label-caps text-label-caps uppercase text-ink-muted">
                    {t("portal.live.contract")}
                  </dt>
                  <dd className="mt-1 font-mono text-body-sm text-ink">olb.event/1</dd>
                </div>
                <div>
                  <dt className="font-label-caps text-label-caps uppercase text-ink-muted">
                    {t("portal.live.events")}
                  </dt>
                  <dd className="mt-1 font-display text-tabular-stats text-ink">{events.length}</dd>
                </div>
                <div>
                  <dt className="font-label-caps text-label-caps uppercase text-ink-muted">
                    {t("portal.live.lastSeq")}
                  </dt>
                  <dd className="mt-1 font-display text-tabular-stats text-ink">{state.lastSeq}</dd>
                </div>
                <div>
                  <dt className="font-label-caps text-label-caps uppercase text-ink-muted">
                    {t("portal.live.source")}
                  </dt>
                  <dd className="mt-1 font-mono text-body-sm text-ink">
                    {demo ? t("portal.live.demoSource") : "olb-api"}
                  </dd>
                </div>
              </dl>
              <p className="mt-4 border-t border-line pt-4 font-body text-body-sm leading-relaxed text-ink-muted">
                {t("portal.live.pitchNoteLead")}{" "}
                <span className="font-mono text-ink">olb-vision</span>{" "}
                {t("portal.live.pitchNoteTail")}
              </p>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
