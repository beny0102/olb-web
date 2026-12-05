import { parseRealtimeMessage, type RealtimeMessage } from "@olb/contract";
import type { AnyEvent } from "./types";

/** A state-bearing SSE frame from `olb-api` on `/games/:id/stream`. */
export type GameStreamMessage = Extract<
  RealtimeMessage,
  { type: "snapshot" | "state" }
>;

/**
 * The stream endpoint sends JSON in `event.data`, validated by the contract.
 * Heartbeats, unknown frame types and malformed frames are ignored so a bad
 * frame never replaces a good snapshot.
 */
export function parseStreamMessage(data: string): GameStreamMessage | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(data) as unknown;
  } catch {
    return null;
  }

  try {
    const message = parseRealtimeMessage(parsed);
    return message.type === "heartbeat" ? null : message;
  } catch {
    return null;
  }
}

/**
 * A state from another API replica can arrive after a newer one. The frame's
 * `lastSeq` is the ordering key; older servers omit it, so fall back to `seq`.
 */
export function streamCursor(message: GameStreamMessage): number {
  return message.lastSeq ?? message.seq;
}

/** A state must never be replaced by an older cursor (equal is idempotent). */
export function shouldApplyState(previousSeq: number, nextSeq: number): boolean {
  return nextSeq >= previousSeq;
}

/**
 * Merges a cursor read into the events already rendered. Identity is the event
 * id; a repeated id replaces its earlier copy instead of duplicating the feed.
 */
export function mergeEvents(
  previous: readonly AnyEvent[],
  fresh: readonly AnyEvent[],
): AnyEvent[] {
  const merged = previous.slice();
  const positions = new Map<string, number>();
  merged.forEach((event, index) => positions.set(event.id, index));

  for (const event of fresh) {
    const position = positions.get(event.id);
    if (position === undefined) {
      positions.set(event.id, merged.length);
      merged.push(event);
    } else {
      merged[position] = event;
    }
  }

  return merged.sort((a, b) => a.seq - b.seq);
}

/** The API caps an event page at 10 000; ask for the maximum every time. */
export const EVENT_PAGE_SIZE = 10_000;
/** A hard stop for a corrupt server that keeps returning full pages. */
export const EVENT_PAGE_LIMIT = 10;

export interface EventPageResult {
  events: AnyEvent[];
  /** Highest `seq` actually received, or `null` when the pages were empty. */
  cursor: number | null;
  /** True when the page cap was reached while the last page was still full. */
  more: boolean;
}

/**
 * Reads an event range page by page. The cursor moves only to the highest
 * `seq` actually received: a full page triggers the next request immediately
 * instead of jumping to the game's `lastSeq`, so a truncated response can
 * never skip events. A short page ends the range.
 */
export async function readEventPages(
  startSeq: number,
  fetchPage: (fromSeq: number, limit: number) => Promise<AnyEvent[]>,
  options: { pageSize?: number; maxPages?: number } = {},
): Promise<EventPageResult> {
  const pageSize = Math.max(1, options.pageSize ?? EVENT_PAGE_SIZE);
  const maxPages = Math.max(1, options.maxPages ?? EVENT_PAGE_LIMIT);
  const events: AnyEvent[] = [];
  let cursor: number | null = null;
  let fromSeq = startSeq;
  let more = false;

  for (let page = 0; page < maxPages; page += 1) {
    const fresh = await fetchPage(fromSeq, pageSize);
    if (fresh.length === 0) {
      more = false;
      break;
    }

    events.push(...fresh);
    const highest = fresh.reduce((max, event) => Math.max(max, event.seq), fromSeq - 1);
    cursor = cursor === null ? highest : Math.max(cursor, highest);
    if (fresh.length < pageSize) {
      more = false;
      break;
    }

    // A full page means there may be more right now. Guard against a server
    // that repeats the same seq range so the loop cannot spin forever.
    if (highest < fromSeq) {
      more = false;
      break;
    }
    fromSeq = highest + 1;
    more = page === maxPages - 1;
  }

  return { events, cursor, more };
}

export const SSE_RETRY_BASE_MS = 3_000;
export const SSE_RETRY_MAX_MS = 30_000;

/**
 * Exponential backoff for reconnecting the viewer stream. `Retry-After` is
 * honoured when a transport can observe it, but the wait never exceeds the
 * cap; a server asking for more than the cap gets the cap.
 */
export function sseRetryDelay(
  attempt: number,
  retryAfterSeconds?: number | null,
  options: { baseMs?: number; maxMs?: number } = {},
): number {
  const baseMs = options.baseMs ?? SSE_RETRY_BASE_MS;
  const maxMs = options.maxMs ?? SSE_RETRY_MAX_MS;
  const exponent = Math.max(0, Math.floor(attempt));
  const backoff = Math.min(maxMs, baseMs * 2 ** exponent);
  const retryAfter =
    typeof retryAfterSeconds === "number" && Number.isFinite(retryAfterSeconds)
      ? Math.min(maxMs, Math.max(0, retryAfterSeconds * 1000))
      : 0;
  return Math.max(backoff, retryAfter);
}

export interface EventSourceLike {
  close(): void;
  onopen: ((event: Event) => void) | null;
  onmessage: ((event: MessageEvent) => void) | null;
  onerror: ((event: Event) => void) | null;
}

export interface SseTimers {
  setTimeout(callback: () => void, ms: number): number;
  clearTimeout(handle: number): void;
}

export interface SseConnectionOptions {
  url: string;
  createSource: (url: string) => EventSourceLike;
  onOpen: () => void;
  onMessage: (data: string) => void;
  /** Called as soon as the stream drops, before the retry is scheduled. */
  onError: () => void;
  isHidden?: () => boolean;
  timers?: SseTimers;
  retryBaseMs?: number;
  retryMaxMs?: number;
}

const browserTimers: SseTimers = {
  setTimeout: (callback, ms) => window.setTimeout(callback, ms),
  clearTimeout: (handle) => window.clearTimeout(handle),
};

/** `Retry-After` is not exposed by the browser EventSource API, but a proxy or
 * custom transport may attach it to the error event; read it when present. */
export function eventRetryAfterSeconds(event: Event): number | null {
  const value = (event as Event & { retryAfterSeconds?: unknown }).retryAfterSeconds;
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

/**
 * Owns one EventSource and its reconnection loop. On error it closes the
 * stream, notifies the host (which starts polling) and retries with
 * exponential backoff. Retries pause while the tab is hidden and resume as
 * soon as it becomes visible. A successful open resets the backoff.
 */
export class SseConnection {
  private source: EventSourceLike | null = null;
  private timer: number | null = null;
  private attempt = 0;
  private started = false;
  private stopped = false;
  private readonly timers: SseTimers;

  constructor(private readonly options: SseConnectionOptions) {
    this.timers = options.timers ?? browserTimers;
  }

  start(): void {
    if (this.started || this.stopped) return;
    this.started = true;
    this.connect();
  }

  stop(): void {
    this.stopped = true;
    this.clearTimer();
    this.closeSource();
  }

  /** Call from `visibilitychange`; a visible tab reconnects immediately. */
  handleVisibility(): void {
    if (this.stopped) return;
    if (this.isHidden()) {
      this.clearTimer();
      return;
    }
    if (this.source === null && this.timer === null) this.connect();
  }

  private isHidden(): boolean {
    return this.options.isHidden?.() ?? false;
  }

  private clearTimer(): void {
    if (this.timer === null) return;
    this.timers.clearTimeout(this.timer);
    this.timer = null;
  }

  private closeSource(): void {
    const source = this.source;
    this.source = null;
    source?.close();
  }

  private connect(): void {
    if (this.stopped) return;
    this.clearTimer();
    const source = this.options.createSource(this.options.url);
    this.source = source;

    source.onopen = () => {
      if (this.source !== source || this.stopped) return;
      this.attempt = 0;
      this.options.onOpen();
    };
    source.onmessage = (event) => {
      if (this.source !== source || this.stopped) return;
      this.options.onMessage(event.data);
    };
    source.onerror = (event) => {
      if (this.source !== source || this.stopped) return;
      const retryAfter = eventRetryAfterSeconds(event);
      this.source = null;
      source.close();
      this.options.onError();
      if (this.isHidden()) return;
      const delay = sseRetryDelay(this.attempt, retryAfter, {
        baseMs: this.options.retryBaseMs,
        maxMs: this.options.retryMaxMs,
      });
      this.attempt += 1;
      this.timer = this.timers.setTimeout(() => {
        this.timer = null;
        // The tab may have been hidden while waiting: pause retries and let
        // `visibilitychange` reconnect as soon as it is visible again.
        if (this.isHidden()) return;
        this.connect();
      }, delay);
    };
  }
}
