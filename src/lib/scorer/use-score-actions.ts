"use client";

import { useState } from "react";
import { nextPitchNo, outsAdded } from "@olb/contract/domain";
import type { Event } from "@olb/contract/types";
import type { RunnerAction } from "@/components/scorer/runner-sheet";
import type { ProposalPayload } from "@/lib/scorer/api";
import { ballInPlay, inningEnd, interference, note, pitch, runner } from "@/lib/scorer/events";
import { batterAt } from "@/lib/scorer/lineup";
import type { RulesProfile } from "@/lib/scorer/rules";
import { bannerFor, type EndBanner, type PitchCall } from "@/lib/scorer/score-page";
import { outcome, type OutcomeCode } from "@/lib/scorer/scoring";
import type { GameSnapshot } from "@/lib/scorer/use-game";
import type { useGame } from "@/lib/scorer/use-game";
import type { Lineup, Player } from "@/lib/scorer/types";
import type { Translate } from "@/lib/i18n/types";
import type { GameState } from "@/lib/types";

type Append = ReturnType<typeof useGame>["append"];
type Undo = ReturnType<typeof useGame>["undo"];

export interface UsePlayActionsOptions {
  gameId: string;
  state: GameState | null;
  rules: RulesProfile;
  applied: Event[];
  battingLineup: Lineup | null;
  fieldingLineup: Lineup | null;
  batter: Player | null;
  pitcher: Player | null;
  plateAppearances: number;
  append: Append;
  undo: Undo;
  t: Translate;
}

export interface PlayActions {
  acting: boolean;
  endBanner: EndBanner | null;
  setEndBanner: (banner: EndBanner | null) => void;
  recordPitch: (call: PitchCall) => Promise<boolean>;
  recordOutcome: (code: OutcomeCode) => Promise<boolean>;
  acceptProposal: (payload: ProposalPayload) => Promise<boolean>;
  undoPlay: () => Promise<void>;
  placeAutomaticRunner: () => Promise<void>;
  placeCourtesyRunner: (
    from: "1" | "2" | "3",
    replacementId: string,
  ) => Promise<boolean>;
  recordRunner: (action: RunnerAction) => Promise<boolean>;
  recordInterference: () => Promise<void>;
}

/**
 * The play-by-play writes. The hook owns the in-flight flag and the inning-end
 * banner; panels own their own visibility. Lineup and status writes live in
 * `useScoreAdminActions`.
 */
export function usePlayActions({
  gameId,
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
}: UsePlayActionsOptions): PlayActions {
  const [acting, setActing] = useState(false);
  const [endBanner, setEndBanner] = useState<EndBanner | null>(null);

  const previousBatter =
    battingLineup && plateAppearances > 0
      ? batterAt(battingLineup, plateAppearances - 1)
      : null;

  /**
   * Appends the automatic inning end when the play just recorded was the third
   * out. The fold never advances the half on its own.
   */
  async function closeHalfIfNeeded(
    snapshot: GameSnapshot | null,
    before: GameState,
    added: number,
  ): Promise<void> {
    if (!snapshot || before.outs + added < 3) return;
    const ended = await append(
      inningEnd(gameId, 0, {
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
      const event = pitch(gameId, 0, {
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
      const announced = pitch(gameId, 0, {
        pitchNo: nextPitchNo(applied),
        batter: batter.id,
        pitcher: pitcher?.id ?? "",
        count: { ...state.count },
        call: "X",
      });
      if (!(await append(announced))) return false;

      const payload = outcome(state, code, batter, fieldingLineup?.players ?? []);
      const added = outsAdded(state, ballInPlay(gameId, 0, payload));
      const snapshot = await append(ballInPlay(gameId, 0, payload));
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

  async function undoPlay(): Promise<void> {
    setActing(true);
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
        runner(gameId, 0, {
          player: previousBatter.id,
          from: "bench",
          to: "2",
          kind: "placed",
          out: false,
        }),
      );
      if (!placed) return;
      await append(note(gameId, 0, { text: t("scorer.score.note.autoRunner") }));
    } finally {
      setActing(false);
    }
  }

  async function placeCourtesyRunner(
    from: "1" | "2" | "3",
    replacementId: string,
  ): Promise<boolean> {
    if (!state) return false;
    setActing(true);
    try {
      const replaced = await append(
        runner(gameId, 0, {
          player: replacementId,
          from,
          to: from,
          kind: "other",
          out: false,
        }),
      );
      if (!replaced) return false;
      await append(
        note(gameId, 0, {
          text: t("scorer.score.note.courtesyRunner", { base: from }),
        }),
      );
      return true;
    } finally {
      setActing(false);
    }
  }

  async function recordRunner(action: RunnerAction): Promise<boolean> {
    if (!state) return false;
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
      const event = runner(gameId, 0, {
        player: action.player,
        from: action.from,
        to,
        kind: action.action,
        out,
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

  async function recordInterference(): Promise<void> {
    if (!state || !batter) return;
    setActing(true);
    setEndBanner(null);
    try {
      await append(
        interference(gameId, 0, {
          batter: batter.id,
          kind: "catcher",
          description: t("scorer.score.note.catcherInterference"),
        }),
      );
    } finally {
      setActing(false);
    }
  }

  return {
    acting,
    endBanner,
    setEndBanner,
    recordPitch,
    recordOutcome,
    acceptProposal,
    undoPlay,
    placeAutomaticRunner,
    placeCourtesyRunner,
    recordRunner,
    recordInterference,
  };
}
