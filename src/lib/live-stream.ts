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
