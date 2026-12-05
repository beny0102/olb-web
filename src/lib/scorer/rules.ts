import {
  DEFAULT_RULES,
  normalizeRules,
  type EffectiveRules,
  type GameState,
} from "@olb/contract/domain";
import type { Translate } from "@/lib/i18n/types";
import { localized } from "./messages";
import type { Lineup, Player } from "./types";

export { DEFAULT_RULES, normalizeRules };
export type RulesProfile = EffectiveRules;

/** Human-readable rule validation. Empty means the profile is valid. */
export function validateRules(rules: RulesProfile, t?: Translate): string[] {
  const errors: string[] = [];

  if (!Number.isInteger(rules.innings) || rules.innings < 1 || rules.innings > 12) {
    errors.push(
      localized(
        t,
        "scorer.rules.error.innings",
        "Las entradas deben ser un número entero entre 1 y 12.",
      ),
    );
  }

  if (!Number.isInteger(rules.mercyRuns) || rules.mercyRuns < 1 || rules.mercyRuns > 30) {
    errors.push(
      localized(
        t,
        "scorer.rules.error.mercyRuns",
        "La diferencia de misericordia debe ser un número entero entre 1 y 30.",
      ),
    );
  }

  if (
    !Number.isInteger(rules.mercyAfterInning) ||
    rules.mercyAfterInning < 1 ||
    rules.mercyAfterInning > 12
  ) {
    errors.push(
      localized(
        t,
        "scorer.rules.error.mercyAfter",
        "La misericordia debe empezar en una entrada entre 1 y 12.",
      ),
    );
  }

  if (
    rules.inningLimit !== null &&
    (!Number.isInteger(rules.inningLimit) ||
      rules.inningLimit < 1 ||
      rules.inningLimit > 12)
  ) {
    errors.push(
      localized(
        t,
        "scorer.rules.error.inningLimit",
        "El límite de entradas debe ser nulo o un entero entre 1 y 12.",
      ),
    );
  }

  if (
    rules.pitchLimit !== null &&
    (!Number.isInteger(rules.pitchLimit) ||
      rules.pitchLimit < 1 ||
      rules.pitchLimit > 300)
  ) {
    errors.push(
      localized(
        t,
        "scorer.rules.error.pitchLimit",
        "El límite de lanzamientos debe ser nulo o un entero entre 1 y 300.",
      ),
    );
  }

  return errors;
}

export interface CourtesyRunnerBase {
  from: "1" | "2" | "3";
  runnerId: string;
  replacements: Player[];
}

/**
 * The occupied bases and the players who may run for them. A courtesy runner
 * cannot be a player already on base nor the current batter.
 */
export function courtesyRunnerOptions(
  state: GameState,
  lineup: Lineup,
  batterId: string | null = null,
): CourtesyRunnerBase[] {
  const occupied: Array<{ from: "1" | "2" | "3"; runnerId: string }> = [];
  if (state.bases.first) occupied.push({ from: "1", runnerId: state.bases.first });
  if (state.bases.second) occupied.push({ from: "2", runnerId: state.bases.second });
  if (state.bases.third) occupied.push({ from: "3", runnerId: state.bases.third });

  const onBase = new Set(occupied.map((entry) => entry.runnerId));

  return occupied.map((entry) => ({
    ...entry,
    replacements: lineup.players.filter(
      (player) => !onBase.has(player.id) && player.id !== batterId,
    ),
  }));
}
