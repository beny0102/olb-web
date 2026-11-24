import type { Translate } from "@/lib/i18n/types";
import { foldStored } from "./db";
import type { ApiState } from "./api";
import { localized } from "./messages";
import type { LocalGame, StoredEvent } from "./types";

export type LocalGameStatus = "no-lineup" | "ready" | "live" | "final";

const LOCAL_LABELS: Record<LocalGameStatus, string> = {
  "no-lineup": "Sin lineup",
  ready: "Listo",
  live: "En curso",
  final: "Final",
};

function hasBothLineups(game: LocalGame): boolean {
  return game.lineups.home !== null && game.lineups.away !== null;
}

/** The status a local game shows on the home list, from its log. */
export function localGameStatus(
  game: LocalGame,
  events: readonly StoredEvent[],
): LocalGameStatus {
  if (events.length > 0) {
    const state = foldStored([...events]);
    if (state.status === "live") return "live";
    if (
      state.status === "final" ||
      state.status === "forfeit" ||
      state.status === "suspended"
    ) {
      return "final";
    }
  }
  return hasBothLineups(game) ? "ready" : "no-lineup";
}

/** The label for a local status in the current language. */
export function localGameStatusLabel(
  status: LocalGameStatus,
  t?: Translate,
): string {
  return localized(t, `scorer.status.local.${status}`, LOCAL_LABELS[status]);
}

export type RemoteGameStatus = "scheduled" | "live" | "final" | "suspended";

const REMOTE_LABELS: Record<RemoteGameStatus, string> = {
  scheduled: "Programado",
  live: "En curso",
  final: "Final",
  suspended: "Suspendido",
};

/** The status a league game shows before it is imported. */
export function remoteGameStatus(state: Pick<ApiState, "status">): RemoteGameStatus {
  switch (state.status) {
    case "live":
      return "live";
    case "final":
    case "forfeit":
      return "final";
    case "suspended":
      return "suspended";
    default:
      return "scheduled";
  }
}

/** The label for a league status in the current language. */
export function remoteGameStatusLabel(
  status: RemoteGameStatus,
  t?: Translate,
): string {
  return localized(t, `scorer.status.remote.${status}`, REMOTE_LABELS[status]);
}

export function isFinishedRemoteStatus(status: RemoteGameStatus): boolean {
  return status === "final";
}
