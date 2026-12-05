import { getGame, listGameEvents } from "./api";
import type { GameStore } from "./db";
import { defaultSyncMeta } from "./sync";
import type { StoredEvent } from "./types";

export interface RemoteActivity {
  /** Server events imported into the local log by this check. */
  imported: number;
  /** The server cursor is ahead of the last one this device folded. */
  remoteAhead: boolean;
  /** Another device scored while this one still has an unsynced outbox. */
  blocked: boolean;
  serverLastSeq: number;
}

export interface RemoteCheckOptions {
  /** Tests set this; the browser defaults to `navigator.onLine`. */
  online?: boolean;
  now?: number;
}

function maxSyncedSeq(events: readonly StoredEvent[]): number {
  return events.reduce(
    (max, entry) =>
      entry.status === "synced" ? Math.max(max, entry.event.seq) : max,
    -1,
  );
}

/**
 * The first server sequence this device lacks, or null when its synced slice
 * is contiguous. Own events can be uploaded after another device's, so the
 * highest synced sequence alone does not prove the log is complete.
 */
export function firstMissingSyncedSeq(
  events: readonly StoredEvent[],
): number | null {
  const present = new Set<number>();
  let max = -1;
  for (const entry of events) {
    if (entry.status !== "synced") continue;
    present.add(entry.event.seq);
    max = Math.max(max, entry.event.seq);
  }
  // Server logs start at sequence 1; 0 is the empty-game sentinel, not a
  // missing event.
  for (let seq = 1; seq <= max; seq += 1) {
    if (!present.has(seq)) return seq;
  }
  return null;
}

function isOnline(options: RemoteCheckOptions): boolean {
  if (options.online !== undefined) return options.online;
  return typeof navigator === "undefined" || navigator.onLine !== false;
}

/**
 * Compares the server cursor with the local log. Only a device with an empty
 * outbox may import: inserting another device's events after local pending or
 * failed ones would reorder the fold and the next sync. Offline (or any API
 * failure) returns null and local scoring continues.
 */
export async function checkRemoteActivity(
  store: GameStore,
  gameId: string,
  options: RemoteCheckOptions = {},
): Promise<RemoteActivity | null> {
  if (!isOnline(options)) return null;
  if (!(await store.getGame(gameId))) return null;

  const events = await store.listEvents(gameId);
  const meta = (await store.getSyncMeta(gameId)) ?? defaultSyncMeta(gameId);
  const syncedMax = maxSyncedSeq(events);
  const gap = firstMissingSyncedSeq(events);

  let server: Awaited<ReturnType<typeof getGame>>;
  try {
    server = await getGame(gameId);
  } catch {
    return null;
  }

  // An empty server game and a newly synced `game.start` both report
  // `lastSeq: 0`, so compare against the known cursor as well as the synced
  // tail; otherwise a fresh local setup looks like "another device scored".
  const knownServerSeq = Math.max(meta.lastServerSeq, syncedMax);
  const serverAhead = server.lastSeq > knownServerSeq;

  if (!serverAhead && gap === null) {
    return {
      imported: 0,
      remoteAhead: false,
      blocked: false,
      serverLastSeq: Math.max(meta.lastServerSeq, server.lastSeq),
    };
  }

  const queued = events.filter(
    (entry) => entry.status === "pending" || entry.status === "failed",
  ).length;
  if (queued > 0) {
    // Remember the cursor now, so the next write (after this outbox drains)
    // knows it still has to pull before appending. A gap can exist even when
    // the server cursor equals the highest synced sequence: this device may
    // have uploaded seq 5 while another device's seq 1..4 were never folded.
    const now = options.now ?? Date.now();
    await store.putSyncMeta({
      ...meta,
      lastServerSeq: Math.max(meta.lastServerSeq, server.lastSeq),
      lastServerAt: new Date(now).toISOString(),
    });
    return {
      imported: 0,
      remoteAhead: true,
      blocked: true,
      serverLastSeq: Math.max(meta.lastServerSeq, server.lastSeq),
    };
  }

  // Resuming from the gap (not only from the cursor) repairs logs whose own
  // uploads jumped over another device's events.
  const fromSeq = gap ?? syncedMax + 1;
  let remote;
  try {
    remote = await listGameEvents(gameId, fromSeq);
  } catch {
    return null;
  }
  if (remote.projection !== "full") return null;

  const imported = await store.importSyncedEvents(gameId, remote.events);
  const lastServerSeq = remote.events.reduce(
    (max, event) => Math.max(max, event.seq),
    Math.max(meta.lastServerSeq, server.lastSeq, syncedMax),
  );
  const now = options.now ?? Date.now();
  await store.putSyncMeta({
    ...meta,
    lastServerSeq,
    lastServerAt: new Date(now).toISOString(),
  });

  return {
    imported,
    remoteAhead: true,
    blocked: false,
    serverLastSeq: lastServerSeq,
  };
}

/** True when the stored cursor knows about server events the log lacks. */
export function remoteAheadOfLog(
  events: readonly StoredEvent[],
  meta: { lastServerSeq: number } | null,
): boolean {
  if (firstMissingSyncedSeq(events) !== null) return true;
  if (!meta) return false;
  return meta.lastServerSeq > maxSyncedSeq(events);
}
