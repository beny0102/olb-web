import type { Event, UnknownEvent } from "@olb/contract/types";

/**
 * An event this build can either fold or only store. The contract accepts a
 * well-formed event type from a later minor version and requires consumers to
 * keep it in the log while skipping it in projections.
 */
export type AnyEvent = Event | UnknownEvent;

const KNOWN_EVENT_TYPES: ReadonlySet<string> = new Set<Event["type"]>([
  "game.start",
  "game.end",
  "lineup.set",
  "substitution",
  "pitch",
  "ball_in_play",
  "runner",
  "inning.end",
  "discrepancy",
  "amendment",
  "note",
  "interference",
  "ejection",
  "game.suspend",
  "game.resume",
]);

export function isKnownEvent(event: AnyEvent): event is Event {
  return KNOWN_EVENT_TYPES.has(event.type);
}
