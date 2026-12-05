import type { PitchPayload } from "@olb/contract/types";
import { mercyReached, regulationComplete } from "@olb/contract/domain";
import type { Translate } from "@/lib/i18n/types";
import type { RulesProfile } from "@/lib/scorer/rules";
import type { GameState } from "@/lib/types";

/** Pitch calls the pad can record directly. In-play has its own outcome sheet. */
export type PitchCall = Extract<
  PitchPayload["call"],
  "B" | "C" | "S" | "F" | "T" | "H" | "I"
>;

export function isFinished(status: string): boolean {
  return status === "final" || status === "forfeit";
}

export type EndBanner =
  | { kind: "mercy"; runs: number; afterInning: number }
  | { kind: "regulation" };

/** What the inning end just triggered. Mercy wins when both rules apply. */
export function bannerFor(state: GameState, rules: RulesProfile): EndBanner | null {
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

/** The short status line shared by the read-only panel and the shell subtitle. */
export function statusLabel(state: GameState, t: Translate): string {
  if (isFinished(state.status)) {
    return state.status === "forfeit"
      ? t("scorer.score.forfeit")
      : t("scorer.score.final");
  }
  if (state.status === "suspended") return t("scorer.score.suspended");
  return t("scorer.score.inningSubtitle", {
    inning: state.inning,
    half: t(state.half === "top" ? "scorer.half.top" : "scorer.half.bottom"),
  });
}
