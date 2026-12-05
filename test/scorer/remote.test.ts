import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Event } from "@olb/contract/types";
import { getGame, listGameEvents } from "../../src/lib/scorer/api";
import { MemoryGameStore } from "../../src/lib/scorer/db";
import { gameStart, pitch } from "../../src/lib/scorer/events";
import { checkRemoteActivity, remoteAheadOfLog } from "../../src/lib/scorer/remote";
import { DEFAULT_RULES } from "../../src/lib/scorer/rules";
import type { LocalGame } from "../../src/lib/scorer/types";
import { uuid7 } from "../../src/lib/scorer/uuid7";

vi.mock("../../src/lib/scorer/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../src/lib/scorer/api")>();
  return { ...actual, getGame: vi.fn(), listGameEvents: vi.fn() };
});

const getGameMock = vi.mocked(getGame);
const listEventsMock = vi.mocked(listGameEvents);
const gameId = uuid7();

function game(): LocalGame {
  return {
    id: gameId,
    homeTeam: "Locales",
    awayTeam: "Visitantes",
    scheduledStart: null,
    venue: null,
    createdAt: "2026-04-11T23:00:00.000Z",
    lineups: { home: null, away: null },
    rules: DEFAULT_RULES,
  };
}

function remotePitch(seq: number): Event {
  return pitch(gameId, seq, {
    pitchNo: seq,
    batter: uuid7(),
    pitcher: uuid7(),
    count: { balls: 0, strikes: 0 },
    call: "B",
  });
}

async function storeWithCursor(): Promise<MemoryGameStore> {
  const store = new MemoryGameStore();
  await store.putGame(game());
  await store.appendEvent(gameId, gameStart(gameId, 0));
  await store.markSynced(gameId, 0, gameStart(gameId, 1));
  await store.putSyncMeta({
    gameId,
    lastServerSeq: 1,
    lastServerAt: "2026-04-11T23:00:00.000Z",
    attempts: 0,
    nextAttemptAt: null,
    lastError: null,
  });
  return store;
}

beforeEach(() => {
  getGameMock.mockReset();
  listEventsMock.mockReset();
});

describe("checkRemoteActivity", () => {
  it("does nothing offline", async () => {
    const store = await storeWithCursor();
    expect(await checkRemoteActivity(store, gameId, { online: false })).toBeNull();
    expect(getGameMock).not.toHaveBeenCalled();
  });

  it("imports remote events when the server cursor advanced and the outbox is empty", async () => {
    const store = await storeWithCursor();
    const events = [remotePitch(2), remotePitch(3)];
    getGameMock.mockResolvedValue({
      id: gameId,
      homeTeam: "Locales",
      awayTeam: "Visitantes",
      scheduledStart: null,
      venue: null,
      createdAt: "2026-04-11T23:00:00.000Z",
      lastSeq: 3,
    });
    listEventsMock.mockResolvedValue({ events, projection: "full" });

    const result = await checkRemoteActivity(store, gameId, {
      online: true,
      now: 5_000,
    });

    expect(result).toEqual({
      imported: 2,
      remoteAhead: true,
      blocked: false,
      serverLastSeq: 3,
    });
    expect(listEventsMock).toHaveBeenCalledWith(gameId, 2);
    expect((await store.listEvents(gameId)).map((entry) => entry.event.seq)).toEqual([
      1, 2, 3,
    ]);
    expect(await store.getSyncMeta(gameId)).toMatchObject({
      lastServerSeq: 3,
      lastServerAt: new Date(5_000).toISOString(),
    });
  });

  it("reports another device without reordering a non-empty outbox", async () => {
    const store = await storeWithCursor();
    await store.appendEvent(gameId, remotePitch(1));
    getGameMock.mockResolvedValue({
      id: gameId,
      homeTeam: "Locales",
      awayTeam: "Visitantes",
      scheduledStart: null,
      venue: null,
      createdAt: "2026-04-11T23:00:00.000Z",
      lastSeq: 4,
    });

    const result = await checkRemoteActivity(store, gameId, {
      online: true,
      now: 6_000,
    });

    expect(result).toMatchObject({
      imported: 0,
      remoteAhead: true,
      blocked: true,
      serverLastSeq: 4,
    });
    expect(listEventsMock).not.toHaveBeenCalled();
    // The cursor is stored even while blocked, so a later write pulls first.
    expect(await store.getSyncMeta(gameId)).toMatchObject({ lastServerSeq: 4 });
  });

  it("does not import while a failed event still needs a decision", async () => {
    const store = await storeWithCursor();
    await store.appendEvent(gameId, remotePitch(1));
    await store.markFailed(gameId, 1, {
      status: 409,
      message: "rejected",
      at: "2026-04-11T23:00:00.000Z",
    });
    getGameMock.mockResolvedValue({
      id: gameId,
      homeTeam: "Locales",
      awayTeam: "Visitantes",
      scheduledStart: null,
      venue: null,
      createdAt: "2026-04-11T23:00:00.000Z",
      lastSeq: 4,
    });

    const result = await checkRemoteActivity(store, gameId, {
      online: true,
      now: 6_000,
    });

    expect(result).toMatchObject({
      imported: 0,
      remoteAhead: true,
      blocked: true,
      serverLastSeq: 4,
    });
    expect(listEventsMock).not.toHaveBeenCalled();
  });

  it("repairs the gap after this device's outbox drains", async () => {
    const store = await storeWithCursor();
    const own = remotePitch(5);
    await store.appendEvent(gameId, remotePitch(1));
    await store.markSynced(gameId, 1, own);

    const events = [remotePitch(1), remotePitch(2), remotePitch(3), remotePitch(4)];
    getGameMock.mockResolvedValue({
      id: gameId,
      homeTeam: "Locales",
      awayTeam: "Visitantes",
      scheduledStart: null,
      venue: null,
      createdAt: "2026-04-11T23:00:00.000Z",
      lastSeq: 5,
    });
    listEventsMock.mockResolvedValue({ events, projection: "full" });

    const result = await checkRemoteActivity(store, gameId, {
      online: true,
      now: 7_000,
    });

    expect(result).toMatchObject({
      imported: 4,
      remoteAhead: true,
      blocked: false,
      serverLastSeq: 5,
    });
    expect(listEventsMock).toHaveBeenCalledWith(gameId, 2);
  });

  it("stays quiet when the API fails", async () => {
    const store = await storeWithCursor();
    getGameMock.mockRejectedValue(new Error("offline"));
    expect(await checkRemoteActivity(store, gameId, { online: true })).toBeNull();
  });
});

describe("remoteAheadOfLog", () => {
  function synced(seq: number) {
    return {
      gameId,
      localSeq: seq,
      status: "synced" as const,
      event: { ...remotePitch(seq) },
    };
  }

  it("compares the stored cursor with synced sequences", () => {
    const entries = [synced(1), synced(2), synced(3), synced(4)];
    expect(remoteAheadOfLog(entries, { lastServerSeq: 5 })).toBe(true);
    expect(remoteAheadOfLog(entries, { lastServerSeq: 4 })).toBe(false);
    expect(remoteAheadOfLog(entries, null)).toBe(false);
  });

  it("detects a hole left by another device's events", () => {
    const entries = [synced(1), synced(2), synced(4)];
    expect(remoteAheadOfLog(entries, { lastServerSeq: 4 })).toBe(true);
  });
});
