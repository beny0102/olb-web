"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useI18n } from "@/components/i18n-provider";
import { useAuth } from "@/components/scorer/auth-provider";
import { actionButton, secondaryButton } from "@/components/scorer/buttons";
import { MobilePublicPreview, PublicPreview } from "@/components/scorer/public-preview";
import { ScorerShell } from "@/components/scorer/scorer-shell";
import { ScoreView } from "@/components/scorer/score-view";
import {
  ScoreLoadingState,
  ScoreLockedState,
  ScoreNoSetupState,
  ScoreReadOnlyState,
  ScoreUnavailableState,
} from "@/components/scorer/score-states";
import { isKnownEvent } from "@/lib/scorer/event";
import { hasScoringRole } from "@/lib/scorer/roles";
import { useGameLock } from "@/lib/scorer/game-lock";
import { cacheScoreGameRoutes } from "@/lib/score";
import { isFinished, statusLabel } from "@/lib/scorer/score-page";
import type { ScoreActions } from "@/lib/scorer/score-actions";
import { usePlayActions } from "@/lib/scorer/use-score-actions";
import { useScoreAdminActions } from "@/lib/scorer/use-score-admin-actions";
import { useGame } from "@/lib/scorer/use-game";
import { renumberStored } from "@/lib/scorer/db";
import { DEFAULT_RULES } from "@/lib/scorer/rules";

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

  const gameApi = useGame(id, t, locked);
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
  } = gameApi;

  const [showOutcomes, setShowOutcomes] = useState(false);
  const [showCourtesy, setShowCourtesy] = useState(false);
  const [showRunner, setShowRunner] = useState(false);
  const [showSubstitution, setShowSubstitution] = useState(false);
  const [showEjection, setShowEjection] = useState(false);
  const [confirmFinish, setConfirmFinish] = useState(false);
  const [showRecoveryNote, setShowRecoveryNote] = useState(true);

  // A route change can keep the previous game in state for one render. Do not
  // redirect or render until the snapshot belongs to this route id.
  const ready = !loading && game?.id === id;

  useEffect(() => {
    if (ready && game && !hasSetup) {
      router.replace(`/score/${game.id}`);
    }
  }, [game, hasSetup, ready, router]);

  const gameId = game?.id;
  useEffect(() => {
    if (gameId) cacheScoreGameRoutes(gameId);
  }, [gameId]);

  const rules = game?.rules ?? DEFAULT_RULES;
  const applied = useMemo(
    () => renumberStored(events).filter(isKnownEvent),
    [events],
  );
  const hasStart = events.some((entry) => entry.event.type === "game.start");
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

  const playActions = usePlayActions({
    gameId: id,
    state,
    rules,
    applied,
    battingLineup,
    fieldingLineup,
    batter,
    pitcher,
    plateAppearances,
    append,
    undo,
    t,
  });
  const adminActions = useScoreAdminActions({ gameId: id, append, appendWithGame, finish, t });
  const actions: ScoreActions = {
    ...playActions,
    ...adminActions,
    acting: playActions.acting || adminActions.acting,
  };
  const working = busy || actions.acting;

  if (loading || (game && game.id !== id)) {
    return <ScoreLoadingState id={id} />;
  }
  if (!game || !state) return <ScoreUnavailableState id={id} error={error} />;
  if (!hasSetup) return <ScoreNoSetupState game={game} />;
  if (locked) return <ScoreLockedState game={game} />;

  if (user && !hasScoringRole(memberships)) {
    return (
      <ScoreReadOnlyState
        game={game}
        state={state}
        memberships={memberships}
        pending={pending}
        statusLabel={statusLabel(state, t)}
      />
    );
  }

  const half = t(state.half === "top" ? "scorer.half.top" : "scorer.half.bottom");
  const finished = isFinished(state.status);
  const suspended = state.status === "suspended";
  const subtitle = finished
    ? t("scorer.score.final")
    : suspended
      ? t("scorer.score.suspended")
      : t("scorer.score.inningSubtitle", { inning: state.inning, half });

  const shellActions = finished ? undefined : (
    <>
      {suspended ? (
        <button
          type="button"
          className={actionButton}
          onClick={() => void actions.resume()}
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
            onClick={() => void actions.suspend()}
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
      actions={shellActions}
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

          <ScoreView
            game={game}
            state={state}
            hasStart={hasStart}
            failed={failed}
            batter={batter}
            pitcher={pitcher}
            battingLineup={battingLineup}
            plateAppearances={plateAppearances}
            canUndo={canUndo}
            working={working}
            actions={actions}
            onReload={reload}
            mobilePreview={mobilePreview}
            sheets={{
              showOutcomes,
              setShowOutcomes,
              showCourtesy,
              setShowCourtesy,
              showRunner,
              setShowRunner,
              showSubstitution,
              setShowSubstitution,
              showEjection,
              setShowEjection,
              confirmFinish,
              setConfirmFinish,
            }}
          />
        </div>
        <aside className="sticky top-space-md hidden self-start xl:block">
          {preview}
        </aside>
      </div>
    </ScorerShell>
  );
}
