import type { Translate } from "@/lib/i18n/types";
import { ApiError, apiErrorLabel, appendEvent } from "./api";
import type { GameStore } from "./db";
import { localized } from "./messages";
import type { StoredEvent, SyncMeta } from "./types";

/** First retry waits two seconds; every failure doubles it up to a minute. */
export const SYNC_BACKOFF_BASE_MS = 2_000;
export const SYNC_BACKOFF_CAP_MS = 60_000;
/** A server `Retry-After` may ask for more than the exponential cap. */
export const SYNC_RETRY_AFTER_CAP_MS = 10 * 60_000;

/** The outcome of one drain of the local outbox for a game. */
export interface SyncResult {
  /** Events the server accepted during this run. */
  synced: number;
  /** Events still pending when the run stopped. */
  pending: number;
  /** Events rejected with a terminal status and waiting for a decision. */
  failed: number;
  /** A localized message for the pill, or null when the outbox drained. */
  error: string | null;
  /** Whether retrying later can succeed (network, timeout, 429, 5xx). */
  retryable: boolean;
  /** The network never answered, whatever `navigator.onLine` says. */
  offline: boolean;
  /** Milliseconds until the next automatic attempt, or null. */
  retryAfterMs: number | null;
  /** True when this run moved an event to the terminal `failed` state. */
  terminal: boolean;
}

export interface SyncOptions {
  /** Ignore the stored backoff, for the explicit "sync now" button. */
  force?: boolean;
  now?: number;
}

/** 400/409/413 will not change by retrying the exact same event. */
export function isTerminalStatus(status: number): boolean {
  return status === 400 || status === 409 || status === 413;
}

/** True for failures that deserve another attempt without user action. */
export function isRetryableStatus(status: number): boolean {
  return status === 0 || status === 408 || status === 429 || status >= 500;
}

/** Exponential backoff with a cap; a larger `Retry-After` wins. */
export function backoffDelayMs(
  attempts: number,
  retryAfterMs = 0,
): number {
  const exponent = Math.max(0, attempts - 1);
  const exponential = Math.min(
    SYNC_BACKOFF_BASE_MS * 2 ** exponent,
    SYNC_BACKOFF_CAP_MS,
  );
  const server = Math.min(
    Math.max(0, retryAfterMs),
    SYNC_RETRY_AFTER_CAP_MS,
  );
  return Math.max(exponential, server);
}

export function defaultSyncMeta(gameId: string): SyncMeta {
  return {
    gameId,
    lastServerSeq: 0,
    lastServerAt: null,
    attempts: 0,
    nextAttemptAt: null,
    lastError: null,
  };
}

function failureLabel(caught: unknown, t?: Translate): string {
  if (caught instanceof ApiError) {
    return apiErrorLabel(caught, t) ?? caught.message;
  }
  return localized(t, "scorer.sync.error", "No pudimos sincronizar las jugadas.");
}

/**
 * Uploads the pending slice of one game in local order. The local log is the
 * outbox: an event is only marked synced after the server acknowledges it, and
 * a rejected event stops the run so a later event never jumps ahead of it.
 *
 * A 400/409/413 event becomes terminal (`failed`) with the server message and
 * leaves the pending queue. Retryable failures keep it pending and store the
 * exponential backoff, so every tab and the next page load agree on when the
 * next attempt is due.
 *
 * The event `id` makes the POST idempotent, so a retry after a lost response
 * returns the stored event instead of appending a duplicate.
 */
export function syncGame(
  store: GameStore,
  gameId: string,
  t?: Translate,
  options: SyncOptions = {},
): Promise<SyncResult> {
  const active =
    inFlight.get(store) ?? new Map<string, Promise<SyncResult>>();
  inFlight.set(store, active);

  const running = active.get(gameId);
  if (running) return running;

  const task = runSync(store, gameId, t, options).finally(() => {
    // Only the run that owns the slot clears it; a newer run may have
    // replaced the entry after this one settled.
    if (active.get(gameId) === task) active.delete(gameId);
  });
  active.set(gameId, task);
  return task;
}

/**
 * The timer, the online event and a manual "sync now" can all call `syncGame`
 * for the same game. One in-flight drain per game and store keeps them from
 * POSTing the same event twice; later callers join the running promise.
 */
const inFlight = new WeakMap<GameStore, Map<string, Promise<SyncResult>>>();

async function runSync(
  store: GameStore,
  gameId: string,
  t?: Translate,
  options: SyncOptions = {},
): Promise<SyncResult> {
  const now = options.now ?? Date.now();
  const meta = (await store.getSyncMeta(gameId)) ?? defaultSyncMeta(gameId);
  let failed = (await store.failedEvents(gameId)).length;

  if (failed > 0) {
    const first = (await store.failedEvents(gameId))[0];
    return {
      synced: 0,
      pending: (await store.pendingEvents(gameId)).length,
      failed,
      error: first?.failure?.message ?? null,
      retryable: false,
      offline: false,
      retryAfterMs: null,
      terminal: false,
    };
  }

  if (
    !options.force &&
    meta.nextAttemptAt !== null &&
    meta.nextAttemptAt > now
  ) {
    return {
      synced: 0,
      pending: (await store.pendingEvents(gameId)).length,
      failed: 0,
      error: meta.lastError,
      retryable: true,
      offline: false,
      retryAfterMs: meta.nextAttemptAt - now,
      terminal: false,
    };
  }

  let synced = 0;
  let lastServerSeq = meta.lastServerSeq;
  let lastServerAt = meta.lastServerAt;

  for (const entry of await store.pendingEvents(gameId)) {
    try {
      const serverEvent = await appendEvent(gameId, entry.event);
      await store.markSynced(gameId, entry.localSeq, serverEvent);
      synced += 1;
      lastServerSeq = Math.max(lastServerSeq, serverEvent.seq);
      if (
        lastServerAt === null ||
        Date.parse(serverEvent.recordedAt) > Date.parse(lastServerAt)
      ) {
        lastServerAt = serverEvent.recordedAt;
      }
    } catch (caught) {
      const error = failureLabel(caught, t);

      if (caught instanceof ApiError && isTerminalStatus(caught.status)) {
        await store.markFailed(gameId, entry.localSeq, {
          status: caught.status,
          message: error,
          ...(caught.serverMessage ? { serverMessage: caught.serverMessage } : {}),
          at: new Date(now).toISOString(),
        });
        failed += 1;
        const pending = (await store.pendingEvents(gameId)).length;
        await store.putSyncMeta({
          ...meta,
          lastServerSeq,
          lastServerAt,
          attempts: 0,
          nextAttemptAt: null,
          lastError: error,
        });
        return {
          synced,
          pending,
          failed,
          error,
          retryable: false,
          offline: false,
          retryAfterMs: null,
          terminal: true,
        };
      }

      const pending = (await store.pendingEvents(gameId)).length;
      const retryable =
        caught instanceof ApiError ? isRetryableStatus(caught.status) : true;
      const retryAfterMs = retryable
        ? backoffDelayMs(
            meta.attempts + 1,
            caught instanceof ApiError ? caught.retryAfterMs : 0,
          )
        : null;

      await store.putSyncMeta({
        ...meta,
        lastServerSeq,
        lastServerAt,
        attempts: retryable ? meta.attempts + 1 : meta.attempts,
        nextAttemptAt: retryAfterMs === null ? null : now + retryAfterMs,
        lastError: error,
      });

      return {
        synced,
        pending,
        failed,
        error,
        retryable,
        offline: caught instanceof ApiError ? caught.status === 0 : false,
        retryAfterMs,
        terminal: false,
      };
    }
  }

  await store.putSyncMeta({
    ...meta,
    lastServerSeq,
    lastServerAt,
    attempts: 0,
    nextAttemptAt: null,
    lastError: null,
  });

  return {
    synced,
    pending: (await store.pendingEvents(gameId)).length,
    failed,
    error: null,
    retryable: false,
    offline: false,
    retryAfterMs: null,
    terminal: false,
  };
}

/** How many events of the game still wait for the server. */
export async function countPending(
  store: GameStore,
  gameId: string,
): Promise<number> {
  return (await store.pendingEvents(gameId)).length;
}

/** How many events of the game were rejected and need a decision. */
export async function countFailed(
  store: GameStore,
  gameId: string,
): Promise<number> {
  return (await store.failedEvents(gameId)).length;
}

/** The failed entries of one game, newest last. */
export async function listFailed(
  store: GameStore,
  gameId: string,
): Promise<StoredEvent[]> {
  return store.failedEvents(gameId);
}
