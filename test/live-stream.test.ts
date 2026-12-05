import { initialState } from "@olb/contract/domain";
import { describe, expect, it } from "vitest";
import {
  mergeEvents,
  parseStreamMessage,
  shouldApplyState,
  streamCursor,
} from "@/lib/live-stream";
import type { AnyEvent, Event, GameState } from "@/lib/types";

const GAME_ID = "0192f3a0-5b11-7a02-8f3c-1c9d2e3f4a50";
const PLAYER_A = "0192f3a2-0001-7000-8000-000000000001";
const PLAYER_C = "0192f3a2-0001-7000-8000-000000000003";

const STATE: GameState = {
  ...initialState,
  status: "live",
  inning: 3,
  half: "bottom",
  outs: 1,
  count: { balls: 2, strikes: 1 },
  bases: { first: PLAYER_A, second: null, third: PLAYER_C },
  score: { home: 4, away: 2 },
  battingTeam: "home",
  lastSeq: 7,
};

function message(overrides: Record<string, unknown> = {}): string {
  return JSON.stringify({
    type: "state",
    gameId: GAME_ID,
    seq: 7,
    lastSeq: 7,
    state: STATE,
    ...overrides,
  });
}

function note(id: string, seq: number): Event {
  return {
    contract: "olb.event/1",
    id,
    gameId: GAME_ID,
    seq,
    occurredAt: "2026-03-14T18:00:00.000Z",
    recordedAt: "2026-03-14T18:00:00.000Z",
    source: "human",
    actor: { kind: "service", id: "test" },
    type: "note",
    payload: { text: id },
  } as Event;
}

describe("parseStreamMessage", () => {
  it("accepts snapshot and state frames", () => {
    expect(parseStreamMessage(message({ type: "snapshot" }))?.type).toBe("snapshot");
    expect(parseStreamMessage(message())?.state).toEqual(STATE);
  });

  it("ignores heartbeats, unknown types and malformed frames", () => {
    expect(
      parseStreamMessage(
        JSON.stringify({
          type: "heartbeat",
          gameId: GAME_ID,
          seq: 8,
          lastSeq: 8,
        }),
      ),
    ).toBeNull();
    expect(parseStreamMessage("not json")).toBeNull();
    expect(parseStreamMessage(message({ type: "ping" }))).toBeNull();
    expect(parseStreamMessage(message({ state: { status: "live" } }))).toBeNull();
    expect(parseStreamMessage("[]")).toBeNull();
  });

  it("keeps the frame cursor and falls back to seq when lastSeq is absent", () => {
    const withCursor = parseStreamMessage(message({ lastSeq: 9 }));
    const withoutCursor = parseStreamMessage(
      message({ lastSeq: undefined, seq: 6 }),
    );

    expect(withCursor && streamCursor(withCursor)).toBe(9);
    expect(withoutCursor && streamCursor(withoutCursor)).toBe(6);
  });
});

describe("shouldApplyState", () => {
  it("rejects stale cursors and accepts equal or newer ones", () => {
    expect(shouldApplyState(7, 7)).toBe(true);
    expect(shouldApplyState(8, 7)).toBe(false);
    expect(shouldApplyState(6, 7)).toBe(true);
  });
});

describe("mergeEvents", () => {
  it("appends unseen events and keeps the cursor order", () => {
    const merged = mergeEvents([note("b", 2)], [note("c", 3), note("a", 1)]);

    expect(merged.map((event) => event.id)).toEqual(["a", "b", "c"]);
  });

  it("replaces a repeated id instead of duplicating it", () => {
    const original = note("a", 1);
    const corrected = { ...note("a", 1), payload: { text: "corrected" } } as Event;
    const merged = mergeEvents([original], [corrected]);

    expect(merged).toHaveLength(1);
    expect(merged[0]).toEqual(corrected);
  });

  it("keeps a well-formed unknown event in the merged log", () => {
    const future: AnyEvent = {
      ...note("future", 4),
      type: "pitch_clock",
      payload: { seconds: 12 },
    } as AnyEvent;
    const merged = mergeEvents([note("a", 1)], [future]);

    expect(merged.map((event) => event.id)).toEqual(["a", "future"]);
    expect(merged[1]?.type).toBe("pitch_clock");
  });
});
