import { initialState } from "@olb/contract/domain";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  mergeEvents,
  parseStreamMessage,
  readEventPages,
  shouldApplyState,
  SseConnection,
  sseRetryDelay,
  streamCursor,
  type EventSourceLike,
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

describe("readEventPages", () => {
  const page = (...seqs: number[]) => seqs.map((seq) => note(`e${seq}`, seq));

  it("never moves the cursor past an event that was not received", async () => {
    const calls: Array<[number, number]> = [];
    const result = await readEventPages(
      1,
      async (fromSeq, limit) => {
        calls.push([fromSeq, limit]);
        return fromSeq === 1 ? page(1, 2) : page(3);
      },
      { pageSize: 2 },
    );

    expect(calls).toEqual([
      [1, 2],
      [3, 2],
    ]);
    expect(result.events.map((event) => event.seq)).toEqual([1, 2, 3]);
    expect(result.cursor).toBe(3);
    expect(result.more).toBe(false);
  });

  it("fetches the next page immediately when the page is full", async () => {
    const calls: number[] = [];
    const result = await readEventPages(
      5,
      async (fromSeq) => {
        calls.push(fromSeq);
        if (fromSeq === 5) return page(5, 6);
        if (fromSeq === 7) return page(7, 8);
        return page(9);
      },
      { pageSize: 2 },
    );

    expect(calls).toEqual([5, 7, 9]);
    expect(result.cursor).toBe(9);
    expect(result.more).toBe(false);
  });

  it("reports more when the page cap ends on a full page", async () => {
    const result = await readEventPages(1, async (fromSeq) => page(fromSeq), {
      pageSize: 1,
      maxPages: 2,
    });

    expect(result.events.map((event) => event.seq)).toEqual([1, 2]);
    expect(result.cursor).toBe(2);
    expect(result.more).toBe(true);
  });

  it("stops when the server repeats a range instead of spinning", async () => {
    let calls = 0;
    const result = await readEventPages(
      1,
      async () => {
        calls += 1;
        return page(1);
      },
      { pageSize: 1, maxPages: 3 },
    );

    expect(calls).toBe(2);
    expect(result.cursor).toBe(1);
    expect(result.more).toBe(false);
  });

  it("returns a null cursor for an empty range", async () => {
    const result = await readEventPages(4, async () => []);
    expect(result).toEqual({ events: [], cursor: null, more: false });
  });
});

describe("sseRetryDelay", () => {
  it("backs off exponentially and caps the wait", () => {
    expect(sseRetryDelay(0)).toBe(3_000);
    expect(sseRetryDelay(1)).toBe(6_000);
    expect(sseRetryDelay(2)).toBe(12_000);
    expect(sseRetryDelay(9)).toBe(30_000);
  });

  it("honours Retry-After without exceeding the cap", () => {
    expect(sseRetryDelay(0, 1)).toBe(3_000);
    expect(sseRetryDelay(0, 10)).toBe(10_000);
    expect(sseRetryDelay(0, 600)).toBe(30_000);
  });
});

type DomEvent = Parameters<NonNullable<EventSourceLike["onopen"]>>[0];

class FakeSource implements EventSourceLike {
  onopen: EventSourceLike["onopen"] = null;
  onmessage: EventSourceLike["onmessage"] = null;
  onerror: EventSourceLike["onerror"] = null;
  closed = false;

  close(): void {
    this.closed = true;
  }
}

function sseHarness() {
  vi.useFakeTimers();
  const sources: FakeSource[] = [];
  let hidden = false;
  const onOpen = vi.fn();
  const onError = vi.fn();
  const onMessage = vi.fn();
  const connection = new SseConnection({
    url: "/games/g/stream",
    createSource: () => {
      const source = new FakeSource();
      sources.push(source);
      return source;
    },
    onOpen,
    onMessage,
    onError,
    isHidden: () => hidden,
    timers: {
      setTimeout: (callback, ms) =>
        setTimeout(callback, ms) as unknown as number,
      clearTimeout: (handle) =>
        clearTimeout(handle as unknown as ReturnType<typeof setTimeout>),
    },
  });

  return {
    connection,
    sources,
    onOpen,
    onError,
    onMessage,
    hide: () => {
      hidden = true;
    },
    show: () => {
      hidden = false;
    },
  };
}

describe("SseConnection", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("polls on error and reconnects with exponential backoff, then stops on open", () => {
    const harness = sseHarness();
    harness.connection.start();
    expect(harness.sources).toHaveLength(1);

    const first = harness.sources[0]!;
    first.onerror?.({} as DomEvent);
    expect(first.closed).toBe(true);
    expect(harness.onError).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(2_999);
    expect(harness.sources).toHaveLength(1);
    vi.advanceTimersByTime(1);
    expect(harness.sources).toHaveLength(2);

    const second = harness.sources[1]!;
    second.onerror?.({} as DomEvent);
    vi.advanceTimersByTime(5_999);
    expect(harness.sources).toHaveLength(2);
    vi.advanceTimersByTime(1);
    expect(harness.sources).toHaveLength(3);

    const third = harness.sources[2]!;
    third.onopen?.({} as DomEvent);
    expect(harness.onOpen).toHaveBeenCalledTimes(1);

    third.onerror?.({} as DomEvent);
    vi.advanceTimersByTime(2_999);
    expect(harness.sources).toHaveLength(3);
    vi.advanceTimersByTime(1);
    expect(harness.sources).toHaveLength(4);
    harness.connection.stop();
  });

  it("honours an observable Retry-After on 429", () => {
    const harness = sseHarness();
    harness.connection.start();

    harness.sources[0]!.onerror?.({ retryAfterSeconds: 10 } as unknown as DomEvent);
    vi.advanceTimersByTime(9_999);
    expect(harness.sources).toHaveLength(1);
    vi.advanceTimersByTime(1);
    expect(harness.sources).toHaveLength(2);
    harness.connection.stop();
  });

  it("pauses retries while hidden and resumes on visibility", () => {
    const harness = sseHarness();
    harness.connection.start();

    harness.hide();
    harness.sources[0]!.onerror?.({} as DomEvent);
    vi.advanceTimersByTime(30_000);
    expect(harness.sources).toHaveLength(1);

    harness.show();
    harness.connection.handleVisibility();
    expect(harness.sources).toHaveLength(2);
    harness.connection.stop();
  });

  it("does not connect from a timer that fires while hidden", () => {
    const harness = sseHarness();
    harness.connection.start();

    harness.sources[0]!.onerror?.({} as DomEvent);
    harness.hide();
    vi.advanceTimersByTime(3_000);
    expect(harness.sources).toHaveLength(1);

    harness.show();
    harness.connection.handleVisibility();
    expect(harness.sources).toHaveLength(2);
    harness.connection.stop();
  });

  it("ignores stale source events and stops cleanly", () => {
    const harness = sseHarness();
    harness.connection.start();
    const first = harness.sources[0]!;
    harness.connection.stop();
    expect(first.closed).toBe(true);

    first.onopen?.({} as DomEvent);
    first.onmessage?.({ data: "{}" } as MessageEvent);
    expect(harness.onOpen).not.toHaveBeenCalled();
    expect(harness.onMessage).not.toHaveBeenCalled();
    expect(harness.sources).toHaveLength(1);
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
