"use client";

import type { Dispatch, ReactNode, SetStateAction } from "react";
import { useI18n } from "@/components/i18n-provider";
import { CourtesyRunnerSheet } from "@/components/scorer/courtesy-runner-sheet";
import { EjectionSheet } from "@/components/scorer/ejection-sheet";
import { FailedEventsPanel } from "@/components/scorer/failed-events-panel";
import { FinalCard } from "@/components/scorer/final-card";
import { OutcomePad } from "@/components/scorer/outcome-pad";
import { PitchPad } from "@/components/scorer/pitch-pad";
import { ProposalInbox } from "@/components/scorer/proposal-inbox";
import { FinishPanel, InningEndBanner } from "@/components/scorer/score-endgame";
import { RunnerSheet } from "@/components/scorer/runner-sheet";
import { Scoreboard } from "@/components/scorer/scoreboard";
import { SubstitutionSheet } from "@/components/scorer/substitution-sheet";
import { VerifierLink } from "@/components/scorer/verifier-link";
import { primaryButton, secondaryButton } from "@/components/scorer/buttons";
import { pitchCount, placedRunnerEligible } from "@olb/contract/domain";
import { isFinished } from "@/lib/scorer/score-page";
import { finishMode } from "@/lib/scorer/finish";
import { batterAt } from "@/lib/scorer/lineup";
import { courtesyRunnerOptions, DEFAULT_RULES } from "@/lib/scorer/rules";
import type { ScoreActions } from "@/lib/scorer/score-actions";
import type { Lineup, LocalGame, Player } from "@/lib/scorer/types";
import type { GameState } from "@/lib/types";

export interface ScoreSheets {
  showOutcomes: boolean;
  setShowOutcomes: Dispatch<SetStateAction<boolean>>;
  showCourtesy: boolean;
  setShowCourtesy: Dispatch<SetStateAction<boolean>>;
  showRunner: boolean;
  setShowRunner: Dispatch<SetStateAction<boolean>>;
  showSubstitution: boolean;
  setShowSubstitution: Dispatch<SetStateAction<boolean>>;
  showEjection: boolean;
  setShowEjection: Dispatch<SetStateAction<boolean>>;
  confirmFinish: boolean;
  setConfirmFinish: Dispatch<SetStateAction<boolean>>;
}

interface ScoreViewProps {
  game: LocalGame;
  state: GameState;
  hasStart: boolean;
  failed: number;
  batter: Player | null;
  pitcher: Player | null;
  battingLineup: Lineup | null;
  plateAppearances: number;
  canUndo: boolean;
  working: boolean;
  actions: ScoreActions;
  onReload: () => void;
  sheets: ScoreSheets;
  mobilePreview: ReactNode;
}

/**
 * The live play area: notices, scoreboard, sheets and the pitch pad. The final
 * branch replaces the controls with the closing card.
 */
export function ScoreView({
  game,
  state,
  hasStart,
  failed,
  batter,
  pitcher,
  battingLineup,
  plateAppearances,
  canUndo,
  working,
  actions,
  onReload,
  sheets,
  mobilePreview,
}: ScoreViewProps) {
  const { t } = useI18n();
  const {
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
  } = sheets;

  const rules = game.rules ?? DEFAULT_RULES;
  const finished = isFinished(state.status);
  const suspended = state.status === "suspended";
  const closing = finishMode(state, rules);
  const pitcherPitches = pitcher ? pitchCount(state, pitcher.id) : 0;
  const pitchLimitReached =
    rules.pitchLimit !== null && pitcherPitches >= rules.pitchLimit;
  const previousBatter =
    battingLineup && plateAppearances > 0
      ? batterAt(battingLineup, plateAppearances - 1)
      : null;
  const canPlaceRunner = placedRunnerEligible(state, rules);
  const courtesyOptions = battingLineup
    ? courtesyRunnerOptions(state, battingLineup, batter?.id ?? null)
    : [];
  const canUseCourtesy = rules.courtesyRunner && courtesyOptions.length > 0;

  function playerName(playerId: string): string {
    for (const side of ["away", "home"] as const) {
      const player = game.lineups[side]?.players.find((entry) => entry.id === playerId);
      if (player) return player.name;
    }
    return t("scorer.player.unnamed");
  }

  function closeSheets(): void {
    setShowOutcomes(false);
    setShowCourtesy(false);
    setShowRunner(false);
    setShowSubstitution(false);
    setShowEjection(false);
  }

  async function handleOutcome(code: Parameters<ScoreActions["recordOutcome"]>[0]) {
    await actions.recordOutcome(code);
    setShowOutcomes(false);
  }

  async function handleCourtesyRunner(from: "1" | "2" | "3", replacementId: string) {
    if (await actions.placeCourtesyRunner(from, replacementId)) setShowCourtesy(false);
  }

  async function handleRunner(action: Parameters<ScoreActions["recordRunner"]>[0]) {
    if (await actions.recordRunner(action)) setShowRunner(false);
  }

  async function handleSubstitution(
    selection: Parameters<ScoreActions["substitute"]>[0],
  ) {
    if (await actions.substitute(selection)) setShowSubstitution(false);
  }

  async function handleEjection(selection: Parameters<ScoreActions["eject"]>[0]) {
    await actions.eject(selection);
    setShowEjection(false);
  }

  async function handleFinish(reason: Parameters<ScoreActions["finishGame"]>[0]) {
    if (await actions.finishGame(reason)) setConfirmFinish(false);
  }

  async function handleUndo() {
    closeSheets();
    setConfirmFinish(false);
    await actions.undoPlay();
  }

  return (
    <>
      {failed > 0 ? (
        <FailedEventsPanel gameId={game.id} onResolved={() => void onReload()} />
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
            onAccept={actions.acceptProposal}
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
                onClick={() => void actions.resume()}
                disabled={working}
              >
                {t("scorer.score.resume")}
              </button>
            </section>
          ) : (
            <>
              {confirmFinish ? (
                <FinishPanel
                  game={game}
                  state={state}
                  closing={closing}
                  rules={rules}
                  working={working}
                  onFinish={(reason) => void handleFinish(reason)}
                  onCancel={() => setConfirmFinish(false)}
                />
              ) : null}

              {pitchLimitReached ? (
                <p
                  role="status"
                  className="border-l-4 border-gold bg-surface-low px-space-sm py-space-sm font-body text-body-md text-ink"
                >
                  {t("scorer.score.pitchLimitReached", { limit: rules.pitchLimit ?? 0 })}
                </p>
              ) : null}

              {actions.endBanner ? (
                <InningEndBanner
                  banner={actions.endBanner}
                  working={working}
                  onFinish={() => setConfirmFinish(true)}
                  onContinue={() => actions.setEndBanner(null)}
                />
              ) : null}

              {canPlaceRunner ? (
                <button
                  type="button"
                  className={`${secondaryButton} w-full`}
                  onClick={() => void actions.placeAutomaticRunner()}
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
                    void handleCourtesyRunner(from, replacementId)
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
                  onClick={() => void actions.recordInterference()}
                  disabled={working || !batter}
                >
                  {t("scorer.score.interference")}
                </button>
              </div>

              {showRunner ? (
                <RunnerSheet
                  bases={state.bases}
                  playerName={playerName}
                  onAction={(action) => void handleRunner(action)}
                  onCancel={() => setShowRunner(false)}
                  disabled={working}
                />
              ) : null}

              {showSubstitution ? (
                <SubstitutionSheet
                  teams={{ home: game.homeTeam, away: game.awayTeam }}
                  lineups={game.lineups}
                  rosters={game.rosters}
                  onSubstitute={(selection) => void handleSubstitution(selection)}
                  onCancel={() => setShowSubstitution(false)}
                  disabled={working}
                />
              ) : null}

              {showOutcomes ? (
                <OutcomePad
                  onSelect={(code) => void handleOutcome(code)}
                  onCancel={() => setShowOutcomes(false)}
                  disabled={working}
                />
              ) : (
                <PitchPad
                  onPitch={(call) => void actions.recordPitch(call)}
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
              onEject={(selection) => void handleEjection(selection)}
              onCancel={() => setShowEjection(false)}
              disabled={working}
            />
          ) : null}
        </>
      )}
    </>
  );
}
