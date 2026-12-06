import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Event } from "@olb/contract/types";
import { ApiError, appendEvent } from "../../src/lib/scorer/api";
import { MemoryGameStore } from "../../src/lib/scorer/db";
import { gameStart, pitch } from "../../src/lib/scorer/events";
import {
  SYNC_BACKOFF_CAP_MS,
  backoffDelayMs,
  syncGame,
} from "../../src/lib/scorer/sync";
import { uuid7 } from "../../src/lib/scorer/uuid7";

vi.mock("../../src/lib/scorer/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../src/lib/scorer/api")>();
  return { ...actual, appendEvent: vi.fn() };
});

const appendMock = vi.mocked(appendEvent);
const gameId = uuid7();

function fixtures(): Event[] {
  return [
    gameStart(gameId, 0),
    pitch(gameId, 1, {
      pitchNo: 1,
      batter: uuid7(),
      pitcher: uuid7(),
      count: { balls: 0, strikes: 0 },
      call: "B",
    }),
    pitch(gameId, 2, {
      pitchNo: 2,
      batter: uuid7(),
      pitcher: uuid7(),
      count: { balls: 1, strikes: 0 },
      call: "S",
    }),
  ];
}

async function storeWith(events: Event[]): Promise<MemoryGameStore> {
  const store = new MemoryGameStore();
  for (const event of events) {
    await store.appendEvent(gameId, event);
  }
  return store;
}

beforeEach(() => {
  appendMock.mockReset();
});

describe("backoffDelayMs", () => {
  it("doubles from two seconds and caps at one minute", () => {
    expect(backoffDelayMs(1)).toBe(2_000);
    expect(backoffDelayMs(2)).toBe(4_000);
    expect(backoffDelayMs(3)).toBe(8_000);
    expect(backoffDelayMs(99)).toBe(SYNC_BACKOFF_CAP_MS);
  });

  it("honours a larger Retry-After and caps it at ten minutes", () => {
    expect(backoffDelayMs(1, 30_000)).toBe(30_000);
    expect(backoffDelayMs(6, 30_000)).toBe(SYNC_BACKOFF_CAP_MS);
    expect(backoffDelayMs(1, 60 * 60_000)).toBe(10 * 60_000);
  });
});

describe("syncGame", () => {
  it("uploads pending events in local order and marks them synced", async () => {
    const events = fixtures().slice(1);
    const store = await storeWith(events);
    appendMock.mockImplementation(async (_gameId, event) => event);

    const result = await syncGame(store, gameId);

    expect(result).toEqual({
      synced: 2,
      pending: 0,
      failed: 0,
      error: null,
      retryable: false,
      offline: false,
      retryAfterMs: null,
      terminal: false,
    });
    expect(appendMock.mock.calls.map(([, event]) => event.id)).toEqual(
      events.map((event) => event.id),
    );
    expect(await store.pendingEvents(gameId)).toHaveLength(0);
    expect((await store.listEvents(gameId)).map((entry) => entry.status)).toEqual([
      "synced",
      "synced",
    ]);
  });

  it("stores an exponential backoff on a 500 and keeps the outbox", async () => {
    const store = await storeWith(fixtures().slice(1));
    appendMock.mockRejectedValue(
      new ApiError(500, "El servidor tuvo un problema. Inténtalo de nuevo."),
    );

    const first = await syncGame(store, gameId, undefined, { now: 1_000 });
    expect(first).toMatchObject({
      synced: 0,
      pending: 2,
      failed: 0,
      retryable: true,
      offline: false,
      retryAfterMs: 2_000,
      terminal: false,
    });
    expect(await store.pendingEvents(gameId)).toHaveLength(2);
    expect(await store.getSyncMeta(gameId)).toMatchObject({
      attempts: 1,
      nextAttemptAt: 3_000,
    });
    expect(appendMock).toHaveBeenCalledTimes(1);

    // Before the due time the drain does not touch the network.
    const skipped = await syncGame(store, gameId, undefined, { now: 2_000 });
    expect(skipped.retryAfterMs).toBe(1_000);
    expect(appendMock).toHaveBeenCalledTimes(1);

    const second = await syncGame(store, gameId, undefined, {
      force: true,
      now: 3_000,
    });
    expect(second.retryAfterMs).toBe(4_000);
    expect(await store.getSyncMeta(gameId)).toMatchObject({
      attempts: 2,
      nextAttemptAt: 7_000,
    });
  });

  it("uses Retry-After from a 429 instead of the short backoff", async () => {
    const store = await storeWith(fixtures().slice(1));
    appendMock.mockRejectedValue(
      new ApiError(429, "El servidor limitó las solicitudes.", "rateLimited", {
        retryAfterMs: 90_000,
      }),
    );

    const result = await syncGame(store, gameId, undefined, { now: 10_000 });

    expect(result.retryable).toBe(true);
    expect(result.retryAfterMs).toBe(90_000);
    expect(await store.getSyncMeta(gameId)).toMatchObject({
      nextAttemptAt: 100_000,
    });
  });

  it("moves a 409 to failed with the server message and stops the drain", async () => {
    const events = fixtures();
    const store = await storeWith(events);
    const message = "El identificador de esa jugada pertenece a otro juego.";
    appendMock
      .mockImplementationOnce(async (_gameId, event) => event)
      .mockRejectedValue(
        new ApiError(409, message, "eventGame", { serverMessage: "event id belongs to another game" }),
      );

    const result = await syncGame(store, gameId);

    expect(result).toMatchObject({
      synced: 1,
      pending: 1,
      failed: 1,
      retryable: false,
      terminal: true,
      error: message,
    });
    const stored = await store.listEvents(gameId);
    expect(stored.map((entry) => entry.status)).toEqual(["synced", "failed", "pending"]);
    expect(stored[1]?.failure).toMatchObject({
      status: 409,
      message,
      serverMessage: "event id belongs to another game",
    });

    // A later drain must not upload the event that depends on the rejection.
    appendMock.mockClear();
    const blocked = await syncGame(store, gameId);
    expect(blocked).toMatchObject({ synced: 0, pending: 1, failed: 1, terminal: false });
    expect(appendMock).not.toHaveBeenCalled();
  });

  it.each([400, 413])("treats %i as terminal", async (status) => {
    const store = await storeWith(fixtures().slice(1));
    appendMock.mockRejectedValue(new ApiError(status, `rejected ${status}`));

    const result = await syncGame(store, gameId);

    expect(result).toMatchObject({ failed: 1, pending: 1, terminal: true, retryable: false });
    expect(await store.failedEvents(gameId)).toHaveLength(1);
  });

  it("keeps a 401 pending without scheduling a silent retry", async () => {
    const store = await storeWith(fixtures().slice(1));
    appendMock.mockRejectedValue(new ApiError(401, "Tu sesión venció."));

    const result = await syncGame(store, gameId);

    expect(result).toMatchObject({
      pending: 2,
      failed: 0,
      retryable: false,
      retryAfterMs: null,
    });
    expect(await store.getSyncMeta(gameId)).toMatchObject({
      nextAttemptAt: null,
      lastError: "Tu sesión venció.",
    });
  });

  it("marks a network failure offline and retryable", async () => {
    const store = await storeWith(fixtures().slice(1));
    appendMock.mockRejectedValue(new ApiError(0, "Sin conexión."));

    const result = await syncGame(store, gameId);

    expect(result).toMatchObject({
      pending: 2,
      retryable: true,
      offline: true,
      retryAfterMs: 2_000,
    });
  });

  it("joins a concurrent sync for the same game instead of POSTing twice", async () => {
    const events = fixtures().slice(1);
    const store = await storeWith(events);
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    let calls = 0;
    appendMock.mockImplementation(async (_gameId, event) => {
      calls += 1;
      if (calls === 1) await gate;
      return event;
    });

    const first = syncGame(store, gameId);
    const second = syncGame(store, gameId);

    expect(second).toBe(first);
    await vi.waitFor(() => expect(appendMock).toHaveBeenCalledTimes(1));
    release();
    const [a, b] = await Promise.all([first, second]);

    expect(a).toEqual(b);
    expect(appendMock).toHaveBeenCalledTimes(2);
    expect((await store.listEvents(gameId)).every((entry) => entry.status === "synced")).toBe(true);
  });

  it("accepts an already-stored event returned for a duplicate as success", async () => {
    const [event] = fixtures().slice(1);
    const store = await storeWith([event!]);
    const stored = { ...event!, seq: 41 };
    appendMock.mockResolvedValue(stored);

    const result = await syncGame(store, gameId);

    expect(result).toMatchObject({
      synced: 1,
      pending: 0,
      failed: 0,
      terminal: false,
      error: null,
    });
    const entries = await store.listEvents(gameId);
    expect(entries[0]).toMatchObject({ status: "synced", event: stored });
  });
});
