"use client";

import { useState } from "react";
import type { EjectionSelection } from "@/components/scorer/ejection-sheet";
import type { SubstitutionSelection } from "@/components/scorer/substitution-sheet";
import { ejection, gameResume, gameSuspend, note, substitution } from "@/lib/scorer/events";
import type { FinishReason } from "@/lib/scorer/finish";
import { uuid7 } from "@/lib/scorer/uuid7";
import type { useGame } from "@/lib/scorer/use-game";
import type { Translate } from "@/lib/i18n/types";

type Append = ReturnType<typeof useGame>["append"];
type AppendWithGame = ReturnType<typeof useGame>["appendWithGame"];
type Finish = ReturnType<typeof useGame>["finish"];

export interface UseScoreAdminActionsOptions {
  gameId: string;
  append: Append;
  appendWithGame: AppendWithGame;
  finish: Finish;
  t: Translate;
}

export interface ScoreAdminActions {
  acting: boolean;
  substitute: (selection: SubstitutionSelection) => Promise<boolean>;
  suspend: () => Promise<void>;
  resume: () => Promise<void>;
  eject: (selection: EjectionSelection) => Promise<void>;
  finishGame: (reason: FinishReason) => Promise<boolean>;
}

/**
 * Lineup, game-status and ejection writes. Split from the play-by-play hook so
 * each file stays small; both share the screen's in-flight UI through the
 * caller's combined `acting` flag.
 */
export function useScoreAdminActions({
  gameId,
  append,
  appendWithGame,
  finish,
  t,
}: UseScoreAdminActionsOptions): ScoreAdminActions {
  const [acting, setActing] = useState(false);

  async function substitute(selection: SubstitutionSelection): Promise<boolean> {
    setActing(true);
    try {
      const playerInId = selection.playerInId ?? uuid7();
      const snapshot = await appendWithGame(
        substitution(gameId, 0, {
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
      return snapshot !== null;
    } finally {
      setActing(false);
    }
  }

  async function suspend(): Promise<void> {
    setActing(true);
    try {
      await append(
        gameSuspend(gameId, 0, { reason: t("scorer.score.note.suspensionReason") }),
      );
    } finally {
      setActing(false);
    }
  }

  async function resume(): Promise<void> {
    setActing(true);
    try {
      await append(gameResume(gameId, 0));
    } finally {
      setActing(false);
    }
  }

  async function eject(selection: EjectionSelection): Promise<void> {
    setActing(true);
    try {
      const ejected = await append(
        ejection(gameId, 0, {
          person: selection.personId ?? uuid7(),
          role: selection.role,
          reason: selection.reason,
        }),
      );
      if (ejected) {
        await append(
          note(gameId, 0, {
            text: t("scorer.score.note.ejection", {
              name: selection.personName,
              reason: selection.reason,
            }),
          }),
        );
      }
    } finally {
      setActing(false);
    }
  }

  async function finishGame(reason: FinishReason): Promise<boolean> {
    setActing(true);
    try {
      const snapshot = await finish(reason);
      return snapshot !== null;
    } finally {
      setActing(false);
    }
  }

  return { acting, substitute, suspend, resume, eject, finishGame };
}
