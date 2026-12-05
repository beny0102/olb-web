import type { GameStatus, TeamSide } from "@olb/contract/domain";
import type { AnyEvent } from "./event";
import type { RulesProfile } from "./rules";

export type { TeamSide };

export type Coverage = "full" | "summary" | "external";
export type DataSource = "official" | "team_report" | "import" | "external";

/** One player as the league roster exposes them; `id` is the player UUID. */
export interface RosterPlayer {
  id: string;
  name: string;
  position: string;
  jersey: string;
}

export type FieldingPosition =
  | "1"
  | "2"
  | "3"
  | "4"
  | "5"
  | "6"
  | "7"
  | "8"
  | "9"
  | "DH"
  | "PH"
  | "PR";

export interface Player {
  id: string;
  name: string;
  position: FieldingPosition;
  battingSlot: number;
}

export interface Lineup {
  team: TeamSide;
  players: Player[];
  pitcherId: string;
}

export interface LocalGame {
  id: string;
  homeTeam: string;
  awayTeam: string;
  scheduledStart: string | null;
  venue: string | null;
  createdAt: string;
  lineups: { home: Lineup | null; away: Lineup | null };
  rules: RulesProfile;
  seasonId?: string | null;
  competitionId?: string | null;
  homeTeamSeasonId?: string | null;
  awayTeamSeasonId?: string | null;
  coverage?: Coverage;
  dataSource?: DataSource;
  status?: GameStatus;
  score?: { home: number; away: number } | null;
  rosters?: { home: RosterPlayer[]; away: RosterPlayer[] };
  teamSeasonIds?: { home: string; away: string };
}

/**
 * `pending` waits in the outbox, `synced` was accepted, `failed` was rejected
 * with a status the server will not change on retry, `local` is a bookkeeping
 * event that must never be uploaded, and `discarded` is a failed event the
 * user explicitly removed from the local projection.
 */
export type StoredEventStatus =
  | "pending"
  | "synced"
  | "failed"
  | "local"
  | "discarded";

/** Why the server rejected an event for good. Kept for the support export. */
export interface EventFailure {
  status: number;
  /** Localized message shown in the resolution panel. */
  message: string;
  /** The API's own detail, kept verbatim for support. */
  serverMessage?: string;
  at: string;
}

export interface StoredEvent {
  gameId: string;
  localSeq: number;
  status: StoredEventStatus;
  event: AnyEvent;
  failure?: EventFailure;
}

/**
 * Sync bookkeeping for one game: the highest server sequence this device has
 * acknowledged or imported, and the exponential backoff of a retryable
 * failure. Stored apart from the game record so a background check can move
 * the cursor without rewriting the game.
 */
export interface SyncMeta {
  gameId: string;
  lastServerSeq: number;
  lastServerAt: string | null;
  /** Consecutive retryable failures; 0 after a successful drain. */
  attempts: number;
  /** Epoch milliseconds of the next automatic attempt, or null. */
  nextAttemptAt: number | null;
  lastError: string | null;
}
