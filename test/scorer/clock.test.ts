import { describe, expect, it } from "vitest";
import {
  MAX_FUTURE_SKEW_MS,
  clampOccurredAt,
  clampOccurredAtBatch,
} from "../../src/lib/scorer/clock";
import { pitch } from "../../src/lib/scorer/events";
import type { StoredEvent } from "../../src/lib/scorer/types";
import { uuid7 } from "../../src/lib/scorer/uuid7";

const gameId = uuid7();
const serverTime = Date.parse("2026-04-11T23:00:00.000Z");

function storedAt(localSeq: number, occurredAt: string, status: "pending" | "synced"): StoredEvent {
  const event = {
    ...pitch(gameId, localSeq, {
      pitchNo: localSeq,
      batter: uuid7(),
      pitcher: uuid7(),
      count: { balls: 0, strikes: 0 },
      call: "B",
    }),
    occurredAt,
    recordedAt: occurredAt,
  };
  return { gameId, localSeq, status, event };
}

function eventAt(seq: number, occurredAt: string) {
  return {
    ...pitch(gameId, seq, {
      pitchNo: seq,
      batter: uuid7(),
      pitcher: uuid7(),
      count: { balls: 0, strikes: 0 },
      call: "S",
    }),
    occurredAt,
  };
}

describe("clampOccurredAt", () => {
  it("caps a phone clock that is ahead of the newest server time", () => {
    const events = [storedAt(0, "2026-04-11T23:00:00.000Z", "synced")];
    const clamped = clampOccurredAt(
      events,
      eventAt(1, "2026-04-11T23:30:00.000Z"),
      serverTime + 60_000,
    );

    expect(clamped.occurredAt).toBe(
      new Date(serverTime + MAX_FUTURE_SKEW_MS).toISOString(),
    );
  });

  it("keeps a timestamp strictly after the previous local event", () => {
    const events = [storedAt(0, "2026-04-11T23:59:59.999Z", "pending")];
    const clamped = clampOccurredAt(
      events,
      eventAt(1, "2026-04-11T22:00:00.000Z"),
      serverTime,
    );

    expect(clamped.occurredAt).toBe("2026-04-12T00:00:00.000Z");
  });

  it("clamps a future batch one event at a time", () => {
    const batch = clampOccurredAtBatch(
      [],
      [
        eventAt(0, "2030-01-01T00:00:00.000Z"),
        eventAt(1, "2030-01-01T00:00:00.000Z"),
      ],
      serverTime,
    );

    expect(batch.map((event) => Date.parse(event.occurredAt))).toEqual([
      serverTime + MAX_FUTURE_SKEW_MS,
      serverTime + MAX_FUTURE_SKEW_MS + 2,
    ]);
  });

  it("keeps order and caps the step when the log is already past the ceiling", () => {
    const lastOccurredAt = serverTime + MAX_FUTURE_SKEW_MS + 60_000;
    const entry = storedAt(0, new Date(lastOccurredAt).toISOString(), "synced");
    const events = [
      {
        ...entry,
        event: { ...entry.event, recordedAt: new Date(serverTime).toISOString() },
      },
    ];
    const floor = lastOccurredAt + 1;
    const clamped = clampOccurredAt(
      events,
      eventAt(1, "2030-01-01T00:00:00.000Z"),
      serverTime,
    );

    expect(Date.parse(clamped.occurredAt)).toBe(floor + 1);

    const backwards = clampOccurredAt(
      events,
      eventAt(2, "2020-01-01T00:00:00.000Z"),
      serverTime,
    );
    expect(Date.parse(backwards.occurredAt)).toBe(floor);
  });
});
