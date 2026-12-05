"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useI18n } from "@/components/i18n-provider";
import { CourtesyRunnerSheet } from "@/components/scorer/courtesy-runner-sheet";
import { useAuth } from "@/components/scorer/auth-provider";
import { ReadOnlyPanel } from "@/components/scorer/read-only-panel";
import { EjectionSheet, type EjectionSelection } from "@/components/scorer/ejection-sheet";
import { FailedEventsPanel } from "@/components/scorer/failed-events-panel";
import { OutcomePad } from "@/components/scorer/outcome-pad";
import { PitchPad } from "@/components/scorer/pitch-pad";
import { ProposalInbox } from "@/components/scorer/proposal-inbox";
import { MobilePublicPreview, PublicPreview } from "@/components/scorer/public-preview";
import { RunnerSheet, type RunnerAction } from "@/components/scorer/runner-sheet";
import { Scoreboard } from "@/components/scorer/scoreboard";
import { ScorerShell } from "@/components/scorer/scorer-shell";
import {
  SubstitutionSheet,
  type SubstitutionSelection,
} from "@/components/scorer/substitution-sheet";
import { VerifierLink } from "@/components/scorer/verifier-link";
import { isKnownEvent } from "@/lib/scorer/event";
import { VIEWER_URL } from "@/lib/scorer/config";
import {
  ballInPlay,
  ejection,
  gameResume,
  gameSuspend,
  inningEnd,
  interference,
  note,
  pitch,
  runner,
  substitution,
} from "@/lib/scorer/events";
import type { PitchPayload } from "@olb/contract/types";
import {
  mercyReached,
  nextPitchNo,
  outsAdded,
  pitchCount,
  placedRunnerEligible,
  regulationComplete,
} from "@olb/contract/domain";
import type { FinishReason } from "@/lib/scorer/finish";
import { finishExplanation, finishMode, finishTitle } from "@/lib/scorer/finish";
import type { ProposalPayload } from "@/lib/scorer/api";
import { batterAt } from "@/lib/scorer/lineup";
import { useGameLock } from "@/lib/scorer/game-lock";
import { hasScoringRole } from "@/lib/scorer/roles";
import { cacheScoreGameRoutes } from "@/lib/score";
import { uuid7 } from "@/lib/scorer/uuid7";
import {
  courtesyRunnerOptions,
  DEFAULT_RULES,
  type RulesProfile,
} from "@/lib/scorer/rules";
import { outcome, type OutcomeCode } from "@/lib/scorer/scoring";
import { useGame } from "@/lib/scorer/use-game";
import { renumberStored } from "@/lib/scorer/db";
import type { GameState } from "@/lib/types";

type PitchCall = Extract<PitchPayload["call"], "B" | "C" | "S" | "F" | "T" | "H" | "I">;

function isFinished(status: string): boolean {
  return status === "final" || status === "forfeit";
}

type EndBanner =
  | { kind: "mercy"; runs: number; afterInning: number }
  | { kind: "regulation" };

/** What the inning end just triggered. Mercy wins when both rules apply. */
function bannerFor(state: GameState, rules: RulesProfile): EndBanner | null {
  if (mercyReached(state, rules)) {
    return {
      kind: "mercy",
      runs: rules.mercyRuns,
      afterInning: rules.mercyAfterInning,
    };
  }
  if (regulationComplete(state, rules)) return { kind: "regulation" };
  return null;
}

const actionButton =
  "inline-flex min-h-12 items-center justify-center rounded-none border border-line-strong px-space-md font-label-caps text-label-caps uppercase text-ink hover:border-accent hover:text-accent disabled:opacity-50";

const primaryButton =
  "inline-flex min-h-12 items-center justify-center rounded-none border border-accent bg-accent px-space-lg font-label-caps text-label-caps uppercase text-band-ink hover:bg-band";

const secondaryButton =
  "inline-flex min-h-12 items-center justify-center rounded-none border border-line-strong px-space-lg font-label-caps text-label-caps uppercase text-ink hover:border-accent hover:text-accent";

export default function ScorePage() {
  const { t } = useI18n();
  const params = useParams<{ id: string }>();
  const id = typeof params.id === "string" ? params.id : params.id?.[0] ?? "";
  const router = useRouter();
  const { user, memberships } = useAuth();
  const lock = useGameLock(id);
  // During `checking` this tab has not proven ownership yet: treat it as
  // read-only until the lock resolves so two tabs can never both write.
  const locked = lock !== "owner";

  const {
    game,
    events,
    state,
    loading,
    busy,
    error,
    hasSetup,
    pending,
    failed,
    recovered,
    recoveryNote,
    remoteNotice,
    battingLineup,
    fieldingLineup,
    batter,
    pitcher,
    plateAppearances,
    canUndo,
    append,
    appendWithGame,
    undo,
    finish,
    reload,
  } = useGame(id, t, locked);

  const [showOutcomes, setShowOutcomes] = useState(false);
  const [showCourtesy, setShowCourtesy] = useState(false);
  const [showRunner, setShowRunner] = useState(false);
  const [showSubstitution, setShowSubstitution] = useState(false);
  const [showEjection, setShowEjection] = useState(false);
  const [confirmFinish, setConfirmFinish] = useState(false);
  const [showRecoveryNote, setShowRecoveryNote] = useState(true);
  const [acting, setActing] = useState(false);
  const [endBanner, setEndBanner] = useState<EndBanner | null>(null);

  useEffect(() => {
    if (!loading && game && !hasSetup) {
      router.replace(`/score/${game.id}`);
    }
  }, [game, hasSetup, loading, router]);

  const gameId = game?.id;
  useEffect(() => {
    if (gameId) cacheScoreGameRoutes(gameId);
  }, [gameId]);

  const working = busy || acting;
  const rules = game?.rules ?? DEFAULT_RULES;
  const applied = useMemo(
    () => renumberStored(events).filter(isKnownEvent),
    [events],
  );
  const playerNames = useMemo(() => {
    const map: Record<string, string> = {};
    if (!game) return map;
    for (const side of ["away", "home"] as const) {
      for (const player of game.lineups[side]?.players ?? []) {
        map[player.id] = player.name;
      }
    }
    return map;
  }, [game]);
  const pitcherPitches = pitcher && state ? pitchCount(state, pitcher.id) : 0;
  const pitchLimitReached =
    rules.pitchLimit !== null && pitcherPitches >= rules.pitchLimit;
  const previousBatter =
    battingLineup && plateAppearances > 0
      ? batterAt(battingLineup, plateAppearances - 1)
      : null;
  const canPlaceRunner =
    state !== null && placedRunnerEligible(state, rules);
  const courtesyOptions =
    state && battingLineup
      ? courtesyRunnerOptions(state, battingLineup, batter?.id ?? null)
      : [];
  const canUseCourtesy = rules.courtesyRunner && courtesyOptions.length > 0;

  function playerName(playerId: string): string {
    if (!game) return t("scorer.player.unnamed");
    for (const side of ["away", "home"] as const) {
      const player = game.lineups[side]?.players.find((entry) => entry.id === playerId);
      if (player) return player.name;
    }
    return t("scorer.player.unnamed");
  }

  /**
   * Appends the automatic inning end when the play just recorded was the third
   * out. The fold never advances the half on its own.
   */
  async function closeHalfIfNeeded(
    snapshot: Awaited<ReturnType<typeof append>>,
    before: GameState,
    added: number,
  ): Promise<void> {
    if (!snapshot || before.outs + added < 3) return;
    const ended = await append(
      inningEnd(id, 0, {
        inning: before.inning,
        half: before.half,
        runsScored: snapshot.state.runsThisHalf,
        outs: 3,
      }),
    );
    if (ended) setEndBanner(bannerFor(ended.state, rules));
  }

  async function recordPitch(call: PitchCall): Promise<boolean> {
    if (!state || !batter || !pitcher) return false;
    setActing(true);
    setEndBanner(null);

    try {
      const event = pitch(id, 0, {
        pitchNo: nextPitchNo(applied),
        batter: batter.id,
        pitcher: pitcher.id,
        count: { ...state.count },
        call,
      });
      const added = outsAdded(state, event);
      const snapshot = await append(event);
      if (!snapshot) return false;
      await closeHalfIfNeeded(snapshot, state, added);
      return true;
    } finally {
      setActing(false);
    }
  }

  async function recordOutcome(code: OutcomeCode): Promise<boolean> {
    if (!state || !batter) return false;
    setActing(true);
    setEndBanner(null);

    try {
      const announced = pitch(id, 0, {
        pitchNo: nextPitchNo(applied),
        batter: batter.id,
        pitcher: pitcher?.id ?? "",
        count: { ...state.count },
        call: "X",
      });
      if (!(await append(announced))) return false;

      const payload = outcome(state, code, batter, fieldingLineup?.players ?? []);
      const added = outsAdded(state, ballInPlay(id, 0, payload));
      const snapshot = await append(ballInPlay(id, 0, payload));
      setShowOutcomes(false);
      if (!snapshot) return false;
      await closeHalfIfNeeded(snapshot, state, added);
      return true;
    } finally {
      setActing(false);
    }
  }

  /** Applies an accepted proposal through the same append path as a tap. */
  async function acceptProposal(payload: ProposalPayload): Promise<boolean> {
    return payload.kind === "pitch"
      ? recordPitch(payload.call)
      : recordOutcome(payload.code);
  }

  async function handleUndo(): Promise<void> {
    setActing(true);
    setShowOutcomes(false);
    setShowCourtesy(false);
    setShowRunner(false);
    setShowSubstitution(false);
    setShowEjection(false);
    setEndBanner(null);
    try {
      await undo();
    } finally {
      setActing(false);
    }
  }

  async function placeAutomaticRunner(): Promise<void> {
    if (!state || !previousBatter) return;
    setActing(true);
    try {
      const placed = await append(
        runner(id, 0, {
          player: previousBatter.id,
          from: "bench",
          to: "2",
          kind: "placed",
          out: false,
        }),
      );
      if (!placed) return;
      await append(note(id, 0, { text: t("scorer.score.note.autoRunner") }));
    } finally {
      setActing(false);
    }
  }

  async function placeCourtesyRunner(
    from: "1" | "2" | "3",
    replacementId: string,
  ): Promise<void> {
    if (!state) return;
    setActing(true);
    try {
      const replaced = await append(
        runner(id, 0, {
          player: replacementId,
          from,
          to: from,
          kind: "other",
          out: false,
        }),
      );
      if (!replaced) return;
      await append(
        note(id, 0, {
          text: t("scorer.score.note.courtesyRunner", { base: from }),
        }),
      );
      setShowCourtesy(false);
    } finally {
      setActing(false);
    }
  }

  async function recordRunner(action: RunnerAction): Promise<void> {
    if (!state) return;
    setActing(true);
    setEndBanner(null);

    try {
      const to =
        action.action === "pickoff"
          ? action.from
          : action.from === "1"
            ? "2"
            : action.from === "2"
              ? "3"
              : "H";
      const out =
        action.action === "caught_stealing" || action.action === "pickoff";
      const event = runner(id, 0, {
        player: action.player,
        from: action.from,
        to,
        kind: action.action,
        out,
      });
      const added = outsAdded(state, event);
      const snapshot = await append(event);
      if (!snapshot) return;
      setShowRunner(false);
      await closeHalfIfNeeded(snapshot, state, added);
    } finally {
      setActing(false);
    }
  }

  async function recordInterference(): Promise<void> {
    if (!state || !batter) return;
    setActing(true);
    setEndBanner(null);
    try {
      await append(
        interference(id, 0, {
          batter: batter.id,
          kind: "catcher",
          description: t("scorer.score.note.catcherInterference"),
        }),
      );
    } finally {
      setActing(false);
    }
  }

  async function handleSubstitute(selection: SubstitutionSelection): Promise<void> {
    setActing(true);
    try {
      const playerInId = selection.playerInId ?? uuid7();
      const snapshot = await appendWithGame(
        substitution(id, 0, {
          team: selection.team,
          playerIn: playerInId,
          playerOut: selection.playerOut.id,
          position: selection.position,
          battingSlot: selection.playerOut.battingSlot,
          reason: selection.reason,
          ...(selection.reason === "reentry" ? { reentry: true } : {}),
        }),
        (current) => {
          const sideLineup = current.lineups[selection.team];
          if (!sideLineup) return current;
          const players = sideLineup.players.map((player) =>
            player.id === selection.playerOut.id
              ? {
                  ...player,
                  id: playerInId,
                  name: selection.playerInName,
                  position: selection.position,
                }
              : player,
          );
          return {
            ...current,
            lineups: {
              ...current.lineups,
              [selection.team]: {
                ...sideLineup,
                players,
                pitcherId:
                  selection.position === "1" ? playerInId : sideLineup.pitcherId,
              },
            },
          };
        },
      );
      if (!snapshot) return;
      setShowSubstitution(false);
    } finally {
      setActing(false);
    }
  }

  async function handleSuspend(): Promise<void> {
    setActing(true);
    setEndBanner(null);
    try {
      await append(
        gameSuspend(id, 0, { reason: t("scorer.score.note.suspensionReason") }),
      );
      setConfirmFinish(false);
    } finally {
      setActing(false);
    }
  }

  async function handleResume(): Promise<void> {
    setActing(true);
    setEndBanner(null);
    try {
      await append(gameResume(id, 0));
    } finally {
      setActing(false);
    }
  }

  async function handleEject(selection: EjectionSelection): Promise<void> {
    setActing(true);
    try {
      const ejected = await append(
        ejection(id, 0, {
          person: selection.personId ?? uuid7(),
          role: selection.role,
          reason: selection.reason,
        }),
      );
      if (ejected) {
        await append(
          note(id, 0, {
            text: t("scorer.score.note.ejection", {
              name: selection.personName,
              reason: selection.reason,
            }),
          }),
        );
      }
      setShowEjection(false);
    } finally {
      setActing(false);
    }
  }

  async function handleFinish(reason: FinishReason): Promise<void> {
    setActing(true);
    try {
      const snapshot = await finish(reason);
      if (snapshot) setConfirmFinish(false);
    } finally {
      setActing(false);
    }
  }

  if (loading) {
    return (
      <ScorerShell
        title={t("scorer.score.title")}
        backHref={id ? `/score/${id}` : "/score"}
        gameId={id || undefined}
      >
        <p className="border border-line bg-raised px-space-md py-space-md font-body text-body-md text-ink-muted">
          {t("scorer.score.loading")}
        </p>
      </ScorerShell>
    );
  }

  if (!game || !state) {
    return (
      <ScorerShell
        title={t("scorer.score.title")}
        backHref="/score"
        gameId={id || undefined}
      >
        <div className="border border-line-strong bg-raised px-space-md py-space-md">
          <p className="font-display text-headline-sm text-ink">
            {error ?? t("scorer.score.gameNotFound")}
          </p>
          <Link href="/score" className={`${secondaryButton} mt-space-md`}>
            {t("scorer.score.backHome")}
          </Link>
        </div>
      </ScorerShell>
    );
  }

  if (!hasSetup) {
    return (
      <ScorerShell
        title={`${game.awayTeam} @ ${game.homeTeam}`}
        backHref={`/score/${game.id}`}
        gameId={game.id}
      >
        <p className="border border-line bg-raised px-space-md py-space-md font-body text-body-md text-ink-muted">
          {t("scorer.score.noLineups")}
        </p>
      </ScorerShell>
    );
  }

  if (locked) {
    return (
      <ScorerShell
        title={`${game.awayTeam} @ ${game.homeTeam}`}
        subtitle={t("scorer.lock.title")}
        backHref={`/score/${game.id}`}
        backLabel={t("scorer.score.gameBack")}
        gameId={game.id}
        hideSync
      >
        <div
          role="status"
          className="border-l-4 border-gold bg-surface-low px-space-md py-space-md"
        >
          <p className="font-display text-headline-sm text-ink">
            {t("scorer.lock.readOnly")}
          </p>
          <p className="mt-space-xs font-body text-body-md text-ink-muted">
            {t("scorer.lock.hint")}
          </p>
          <Link href="/score" className={`${secondaryButton} mt-space-md`}>
            {t("scorer.lock.backHome")}
          </Link>
        </div>
      </ScorerShell>
    );
  }

  if (user && !hasScoringRole(memberships)) {
    const statusLabel = isFinished(state.status)
      ? state.status === "forfeit"
        ? t("scorer.score.forfeit")
        : t("scorer.score.final")
      : state.status === "suspended"
        ? t("scorer.score.suspended")
        : t("scorer.score.inningSubtitle", {
            inning: state.inning,
            half: t(state.half === "top" ? "scorer.half.top" : "scorer.half.bottom"),
          });

    return (
      <ScorerShell
        title={`${game.awayTeam} @ ${game.homeTeam}`}
        backHref={`/score/${game.id}`}
        backLabel={t("scorer.score.gameBack")}
        gameId={game.id}
        hideSync
      >
        <ReadOnlyPanel
          gameId={game.id}
          memberships={memberships}
          pendingPlays={pending}
          scoreline={`${game.awayTeam} ${state.score.away} — ${state.score.home} ${game.homeTeam}`}
          statusLabel={statusLabel}
        />
      </ScorerShell>
    );
  }

  const half = t(state.half === "top" ? "scorer.half.top" : "scorer.half.bottom");
  const finished = isFinished(state.status);
  const suspended = state.status === "suspended";
  const closing = finishMode(state, rules);
  const hasStart = events.some((entry) => entry.event.type === "game.start");
  const subtitle = finished
    ? t("scorer.score.final")
    : suspended
      ? t("scorer.score.suspended")
      : t("scorer.score.inningSubtitle", { inning: state.inning, half });

  const actions = finished ? undefined : (
    <>
      {suspended ? (
        <button
          type="button"
          className={actionButton}
          onClick={() => void handleResume()}
          disabled={working}
        >
          {t("scorer.score.resume")}
        </button>
      ) : (
        <>
          <button
            type="button"
            className={actionButton}
            onClick={() => setConfirmFinish(true)}
            disabled={working}
          >
            {t("scorer.score.finish")}
          </button>
          <button
            type="button"
            className={actionButton}
            onClick={() => void handleSuspend()}
            disabled={working}
          >
            {t("scorer.score.suspend")}
          </button>
        </>
      )}
      <button
        type="button"
        className={actionButton}
        onClick={() => {
          setShowEjection((current) => !current);
          setShowSubstitution(false);
          setShowRunner(false);
        }}
        disabled={working}
      >
        {t("scorer.score.eject")}
      </button>
    </>
  );

  const previewProps = {
    gameId: game.id,
    awayTeam: game.awayTeam,
    homeTeam: game.homeTeam,
    state,
    events: applied,
    names: playerNames,
    batter: batter?.name ?? null,
    pitcher: pitcher?.name ?? null,
    pending,
  };
  const preview = <PublicPreview {...previewProps} />;
  const mobilePreview = <MobilePublicPreview {...previewProps} />;

  return (
    <ScorerShell
      title={`${game.awayTeam} @ ${game.homeTeam}`}
      subtitle={subtitle}
      backHref={`/score/${game.id}`}
      backLabel={t("scorer.score.gameBack")}
      actions={actions}
      gameId={game.id}
      wide
    >
      <div className="grid gap-space-md xl:grid-cols-[minmax(0,1fr)_22rem] xl:items-start xl:gap-space-lg">
        <div className="min-w-0 space-y-space-md">
          {recoveryNote && showRecoveryNote ? (
            <div
              role="status"
              className="flex flex-wrap items-center justify-between gap-space-sm border-l-4 border-gold bg-surface-low px-space-sm py-space-sm"
            >
              <p className="font-body text-body-sm text-ink">
                {recoveryNote}
                {recovered > 0 ? ` · ${t("scorer.score.recoveredLocal")}` : null}
              </p>
              <button
                type="button"
                onClick={() => setShowRecoveryNote(false)}
                className={secondaryButton}
              >
                {t("common.close")}
              </button>
            </div>
          ) : null}

          {remoteNotice ? (
            <div
              role="status"
              className="border-l-4 border-gold bg-surface-low px-space-sm py-space-sm font-body text-body-sm text-ink"
            >
              {t(
                remoteNotice === "imported"
                  ? "scorer.score.remoteImported"
                  : "scorer.score.remoteBlocked",
              )}
            </div>
          ) : null}

          {error ? (
            <p
              role="alert"
              className="border-l-4 border-accent bg-accent-soft px-space-sm py-space-sm font-body text-body-md text-ink"
            >
              {error}
            </p>
          ) : null}

          {failed > 0 ? (
            <FailedEventsPanel
              gameId={game.id}
              onResolved={() => void reload()}
            />
          ) : null}

          {finished ? (
            <>
              <FinalCard
                awayTeam={game.awayTeam}
                homeTeam={game.homeTeam}
                awayScore={state.score.away}
                homeScore={state.score.home}
                gameId={game.id}
                status={state.status}
              />
              {mobilePreview}
            </>
          ) : (
            <>
              {hasStart ? <VerifierLink gameId={game.id} /> : null}

              <ProposalInbox
                gameId={game.id}
                onAccept={acceptProposal}
                disabled={working || suspended}
              />

              <Scoreboard
                state={state}
                awayTeam={game.awayTeam}
                homeTeam={game.homeTeam}
                batter={batter?.name ?? null}
                pitcher={pitcher?.name ?? null}
                pitcherPitches={pitcherPitches}
                pitchLimit={rules.pitchLimit}
              />

              {mobilePreview}

              {suspended ? (
                <section className="border border-line-strong bg-raised px-space-md py-space-md">
                  <p className="font-label-caps text-label-caps uppercase text-accent">
                    {t("scorer.score.suspended")}
                  </p>
                  <p className="mt-space-xs font-body text-body-md text-ink-muted">
                    {t("scorer.score.resumeBody")}
                  </p>
                  <button
                    type="button"
                    className={`${primaryButton} mt-space-md`}
                    onClick={() => void handleResume()}
                    disabled={working}
                  >
                    {t("scorer.score.resume")}
                  </button>
                </section>
              ) : (
                <>
                  {confirmFinish ? (
                    <section className="border border-line-strong bg-raised px-space-md py-space-md">
                      <p className="font-label-caps text-label-caps uppercase text-accent">
                        {finishTitle(closing, t)}
                      </p>
                      <p className="mt-space-xs font-display text-headline-sm text-ink">
                        {game.awayTeam} {state.score.away} — {state.score.home} {game.homeTeam}
                      </p>
                      <p className="mt-space-xs font-body text-body-sm text-ink-muted">
                        {t("scorer.score.inningSubtitle", { inning: state.inning, half })}
                      </p>
                      <p className="mt-space-xs font-body text-body-md text-ink-muted">
                        {finishExplanation(state, closing, rules, t)}
                      </p>
                      <div className="mt-space-md flex flex-wrap gap-space-sm">
                        {closing === "completed" ? (
                          <>
                            <button
                              type="button"
                              className={primaryButton}
                              onClick={() => void handleFinish("completed")}
                              disabled={working}
                            >
                              {t("scorer.score.confirmFinish")}
                            </button>
                            <button
                              type="button"
                              className={secondaryButton}
                              onClick={() => setConfirmFinish(false)}
                              disabled={working}
                            >
                              {t("common.cancel")}
                            </button>
                          </>
                        ) : closing === "shortened" ? (
                          <>
                            <button
                              type="button"
                              className={primaryButton}
                              onClick={() => void handleFinish("shortened")}
                              disabled={working}
                            >
                              {t("scorer.score.confirmShortened")}
                            </button>
                            <button
                              type="button"
                              className={secondaryButton}
                              onClick={() => setConfirmFinish(false)}
                              disabled={working}
                            >
                              {t("scorer.score.keepScoring")}
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            className={secondaryButton}
                            onClick={() => setConfirmFinish(false)}
                            disabled={working}
                          >
                            {t("common.back")}
                          </button>
                        )}
                      </div>
                    </section>
                  ) : null}

                  {pitchLimitReached ? (
                    <p
                      role="status"
                      className="border-l-4 border-gold bg-surface-low px-space-sm py-space-sm font-body text-body-md text-ink"
                    >
                      {t("scorer.score.pitchLimitReached", { limit: rules.pitchLimit ?? 0 })}
                    </p>
                  ) : null}

                  {endBanner ? (
                    <section className="border-l-4 border-accent bg-accent-soft px-space-sm py-space-sm">
                      <p className="font-display text-headline-sm text-ink">
                        {endBanner.kind === "mercy"
                          ? t("scorer.score.mercyBanner", {
                              runs: endBanner.runs,
                              inning: endBanner.afterInning,
                            })
                          : t("scorer.score.regulationComplete")}
                      </p>
                      <div className="mt-space-sm flex flex-wrap gap-space-sm">
                        <button
                          type="button"
                          className={primaryButton}
                          onClick={() => setConfirmFinish(true)}
                          disabled={working}
                        >
                          {t("scorer.score.finish")}
                        </button>
                        <button
                          type="button"
                          className={secondaryButton}
                          onClick={() => setEndBanner(null)}
                          disabled={working}
                        >
                          {t("scorer.score.continue")}
                        </button>
                      </div>
                    </section>
                  ) : null}

                  {canPlaceRunner ? (
                    <button
                      type="button"
                      className={`${secondaryButton} w-full`}
                      onClick={() => void placeAutomaticRunner()}
                      disabled={working || !previousBatter}
                    >
                      {t("scorer.score.placeRunner")}
                    </button>
                  ) : null}

                  {canUseCourtesy ? (
                    <button
                      type="button"
                      className={`${secondaryButton} w-full`}
                      onClick={() => setShowCourtesy((current) => !current)}
                      disabled={working}
                    >
                      {t("scorer.score.courtesyRunner")}
                    </button>
                  ) : null}

                  {showCourtesy && canUseCourtesy ? (
                    <CourtesyRunnerSheet
                      options={courtesyOptions}
                      onSelect={(from, replacementId) =>
                        void placeCourtesyRunner(from, replacementId)
                      }
                      onCancel={() => setShowCourtesy(false)}
                      disabled={working}
                    />
                  ) : null}

                  <div className="grid gap-space-sm sm:grid-cols-2">
                    <button
                      type="button"
                      className={secondaryButton}
                      onClick={() => {
                        setShowRunner((current) => !current);
                        setShowSubstitution(false);
                        setShowOutcomes(false);
                        setShowEjection(false);
                      }}
                      disabled={working}
                    >
                      {t("scorer.score.stealRunner")}
                    </button>
                    <button
                      type="button"
                      className={secondaryButton}
                      onClick={() => {
                        setShowSubstitution((current) => !current);
                        setShowRunner(false);
                        setShowOutcomes(false);
                        setShowEjection(false);
                      }}
                      disabled={working}
                    >
                      {t("scorer.score.substitution")}
                    </button>
                    <button
                      type="button"
                      className={`${secondaryButton} sm:col-span-2`}
                      onClick={() => void recordInterference()}
                      disabled={working || !batter}
                    >
                      {t("scorer.score.interference")}
                    </button>
                  </div>

                  {showRunner ? (
                    <RunnerSheet
                      bases={state.bases}
                      playerName={playerName}
                      onAction={(action) => void recordRunner(action)}
                      onCancel={() => setShowRunner(false)}
                      disabled={working}
                    />
                  ) : null}

                  {showSubstitution ? (
                    <SubstitutionSheet
                      teams={{ home: game.homeTeam, away: game.awayTeam }}
                      lineups={game.lineups}
                      rosters={game.rosters}
                      onSubstitute={(selection) => void handleSubstitute(selection)}
                      onCancel={() => setShowSubstitution(false)}
                      disabled={working}
                    />
                  ) : null}

                  {showOutcomes ? (
                    <OutcomePad
                      onSelect={(code) => void recordOutcome(code)}
                      onCancel={() => setShowOutcomes(false)}
                      disabled={working}
                    />
                  ) : (
                    <PitchPad
                      onPitch={(call) => void recordPitch(call)}
                      onInPlay={() => {
                        setShowOutcomes(true);
                        setShowRunner(false);
                        setShowSubstitution(false);
                      }}
                      disabled={working || !batter || !pitcher}
                    />
                  )}

                  <button
                    type="button"
                    className={`${secondaryButton} w-full`}
                    onClick={() => void handleUndo()}
                    disabled={!canUndo || working}
                  >
                    {t("scorer.score.undo")}
                  </button>

                  <p className="font-body text-body-sm text-ink-muted">
                    {t("scorer.score.autoSaveNote")}
                  </p>
                </>
              )}

              {showEjection ? (
                <EjectionSheet
                  teams={{ home: game.homeTeam, away: game.awayTeam }}
                  lineups={game.lineups}
                  onEject={(selection) => void handleEject(selection)}
                  onCancel={() => setShowEjection(false)}
                  disabled={working}
                />
              ) : null}
            </>
          )}
        </div>
        <aside className="sticky top-space-md hidden self-start xl:block">
          {preview}
        </aside>
      </div>
    </ScorerShell>
  );
}

interface FinalCardProps {
  awayTeam: string;
  homeTeam: string;
  awayScore: number;
  homeScore: number;
  gameId: string;
  status: string;
}

function FinalCard({
  awayTeam,
  homeTeam,
  awayScore,
  homeScore,
  gameId,
  status,
}: FinalCardProps) {
  const { t } = useI18n();

  return (
    <section className="border border-line-strong bg-raised px-space-md py-space-lg text-center">
      <p className="font-label-caps text-label-caps uppercase text-accent">
        {status === "forfeit"
          ? t("scorer.score.forfeit")
          : status === "suspended"
            ? t("scorer.score.suspended")
            : t("scorer.score.final")}
      </p>
      <h2 className="mt-space-xs font-display text-headline-lg-mobile text-ink">
        {awayTeam} {awayScore} — {homeScore} {homeTeam}
      </h2>
      <p className="mt-space-sm font-body text-body-md text-ink-muted">
        {t("scorer.score.finalBody")}
      </p>
      <div className="mt-space-lg flex flex-wrap justify-center gap-space-sm">
        <Link href="/score" className={primaryButton}>
          {t("scorer.score.backHome")}
        </Link>
        <a href={`${VIEWER_URL}/score/${gameId}`} className={secondaryButton}>
          {t("scorer.score.viewInViewer")}
        </a>
      </div>
    </section>
  );
}
