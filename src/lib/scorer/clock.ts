import type { AnyEvent } from "./event";
import type { StoredEvent } from "./types";

/**
 * A phone clock can be minutes ahead. The feed and the API only need a
 * plausible local time: `seq` orders the log, so the scorer keeps timestamps
 * monotonic and never more than this skew past the newest server time seen.
 */
export const MAX_FUTURE_SKEW_MS = 5 * 60_000;

function serverTime(events: readonly StoredEvent[]): number | null {
  let newest: number | null = null;
  for (const entry of events) {
    if (entry.status !== "synced") continue;
    const time = Date.parse(entry.event.recordedAt);
    if (Number.isFinite(time) && (newest === null || time > newest)) {
      newest = time;
    }
  }
  return newest;
}

function parseOr(value: string, fallback: number): number {
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function clampOne(
  occurredAt: string,
  lastOccurredAt: number | null,
  newestServer: number | null,
  now: number,
): string {
  const ceiling = (newestServer ?? now) + MAX_FUTURE_SKEW_MS;
  const floor = lastOccurredAt === null ? -Infinity : lastOccurredAt + 1;
  const candidate = parseOr(occurredAt, now);

  // A log can already sit past the skew ceiling (a phone was ahead or a sync
  // restored future timestamps). Monotonic order still wins, but the clock may
  // then advance at most 1 ms beyond the floor instead of accepting another
  // arbitrary future timestamp.
  if (floor > ceiling) {
    return new Date(Math.min(Math.max(candidate, floor), floor + 1)).toISOString();
  }

  return new Date(Math.max(Math.min(candidate, ceiling), floor)).toISOString();
}

/**
 * Returns a copy of `event` with a safe `occurredAt`: strictly after the last
 * event of the local log and at most five minutes past the last server time.
 */
export function clampOccurredAt<T extends AnyEvent>(
  events: readonly StoredEvent[],
  event: T,
  now: number = Date.now(),
): T {
  const last = events.at(-1);
  return {
    ...event,
    occurredAt: clampOne(
      event.occurredAt,
      last ? parseOr(last.event.occurredAt, now) : null,
      serverTime(events),
      now,
    ),
  };
}

/** Clamps a batch as if it were appended one event at a time. */
export function clampOccurredAtBatch<T extends AnyEvent>(
  events: readonly StoredEvent[],
  batch: readonly T[],
  now: number = Date.now(),
): T[] {
  const last = events.at(-1);
  let lastOccurredAt = last ? parseOr(last.event.occurredAt, now) : null;
  const newestServer = serverTime(events);

  return batch.map((event) => {
    const occurredAt = clampOne(
      event.occurredAt,
      lastOccurredAt,
      newestServer,
      now,
    );
    lastOccurredAt = parseOr(occurredAt, now);
    return { ...event, occurredAt };
  });
}
