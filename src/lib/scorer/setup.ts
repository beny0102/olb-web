import { parseEvent } from "@olb/contract";
import type { Event, RulesProfile as ContractRulesProfile } from "@olb/contract/types";
import { gameStart, lineupSet } from "./events";
import type { RulesProfile } from "./rules";
import type { Lineup, LocalGame, Player, TeamSide } from "./types";
import { uuid7 } from "./uuid7";

export interface SetupLineups {
  home: Lineup;
  away: Lineup;
}

const POSITIONS: Player["position"][] = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];

/** The contract flattening of the scorer's nested rules profile. */
function contractRules(rules: RulesProfile): ContractRulesProfile {
  // `RulesProfile` allows extra fields, so the additive domain thresholds ride
  // along in `game.start` and `normalizeRules` can restore them on reload.
  return {
    innings: rules.innings,
    mercy: rules.mercy,
    inningLimit: rules.inningLimit,
    dh: rules.dh,
    courtesyRunner: rules.courtesyRunner,
    pitchLimit: rules.pitchLimit,
    extraInningsPlacedRunner: rules.extraInnings && rules.extraInningsPlacedRunner,
    extraInnings: rules.extraInnings,
    mercyRuns: rules.mercyRuns,
    mercyAfterInning: rules.mercyAfterInning,
    minimumInnings: rules.minimumInnings,
    allowTies: rules.allowTies,
  };
}

function descriptor(name: string, teamSeasonId?: string | null) {
  return { name, ...(teamSeasonId ? { teamSeasonId } : {}) };
}

/** Nine empty batting slots in default fielding positions. */
export function blankLineup(team: TeamSide): Lineup {
  const players: Player[] = POSITIONS.map((position, index) => ({
    id: uuid7(),
    name: "",
    position,
    battingSlot: index + 1,
  }));
  return { team, players, pitcherId: "" };
}

/**
 * The opening events of a game: the start followed by the visitor and home
 * lineups, in that order. Every event is validated against the contract before
 * it reaches the local log.
 */
export function buildStartEvents(
  game: LocalGame,
  lineups: SetupLineups,
  startSeq: number,
): Event[] {
  const events = [
    gameStart(game.id, startSeq, {
      ...(game.venue ? { venue: game.venue } : {}),
      home: descriptor(
        game.homeTeam,
        game.homeTeamSeasonId ?? game.teamSeasonIds?.home,
      ),
      away: descriptor(
        game.awayTeam,
        game.awayTeamSeasonId ?? game.teamSeasonIds?.away,
      ),
      rules: contractRules(game.rules),
    }),
    lineupSet(game.id, startSeq + 1, lineups.away),
    lineupSet(game.id, startSeq + 2, lineups.home),
  ];
  return events.map((event) => parseEvent(event));
}

/** The two lineups for a game whose start event is already in the log. */
export function buildLineupEvents(
  game: LocalGame,
  lineups: SetupLineups,
  startSeq: number,
): Event[] {
  const events = [
    lineupSet(game.id, startSeq, lineups.away),
    lineupSet(game.id, startSeq + 1, lineups.home),
  ];
  return events.map((event) => parseEvent(event));
}
