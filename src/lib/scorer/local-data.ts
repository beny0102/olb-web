import type { Translate } from "@/lib/i18n/types";
import type { GameStore } from "./db";
import { localStore } from "./store";
import { syncGame, type SyncResult } from "./sync";

/** DOM event so every mounted scorer screen reloads after a local wipe. */
export const LOCAL_DATA_CLEARED_EVENT = "olb-local-data-cleared";

export interface OfflineDataCounts {
  games: number;
  pending: number;
  failed: number;
}

/** What a logout or a wipe would remove from this device. */
export async function offlineDataCounts(
  store: GameStore = localStore(),
): Promise<OfflineDataCounts> {
  let pending = 0;
  let failed = 0;
  const games = await store.listGames();

  for (const game of games) {
    const events = await store.listEvents(game.id);
    pending += events.filter((entry) => entry.status === "pending").length;
    failed += events.filter((entry) => entry.status === "failed").length;
  }

  return { games: games.length, pending, failed };
}

/**
 * Deletes cached rosters, local games and the outbox. The caller is
 * responsible for warning when `pending` or `failed` is non-zero; this
 * function never decides that losing local plays is acceptable.
 */
export async function clearOfflineData(
  store: GameStore = localStore(),
): Promise<void> {
  await store.clear();
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(LOCAL_DATA_CLEARED_EVENT));
    window.dispatchEvent(new Event("olb-local-change"));
  }
}

export interface SyncAllResult {
  synced: number;
  pending: number;
  failed: number;
  error: string | null;
}

/** Drains every game outbox once; used by the logout dialog's "sync now". */
export async function syncAllGames(
  store: GameStore = localStore(),
  t?: Translate,
): Promise<SyncAllResult> {
  let synced = 0;
  let pending = 0;
  let failed = 0;
  let error: string | null = null;

  for (const game of await store.listGames()) {
    const result: SyncResult = await syncGame(store, game.id, t, { force: true });
    synced += result.synced;
    pending += result.pending;
    failed += result.failed;
    error ??= result.error;
  }

  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("olb-sync-complete"));
  }

  return { synced, pending, failed, error };
}
