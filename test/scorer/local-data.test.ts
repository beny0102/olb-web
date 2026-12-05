import { describe, expect, it } from "vitest";
import { MemoryGameStore } from "../../src/lib/scorer/db";
import { gameStart } from "../../src/lib/scorer/events";
import {
  clearOfflineData,
  offlineDataCounts,
} from "../../src/lib/scorer/local-data";
import { DEFAULT_RULES } from "../../src/lib/scorer/rules";
import type { LocalGame } from "../../src/lib/scorer/types";
import { uuid7 } from "../../src/lib/scorer/uuid7";

const gameId = uuid7();

function localGame(): LocalGame {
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

describe("offline data", () => {
  it("counts games, pending and failed events before a wipe", async () => {
    const store = new MemoryGameStore();
    await store.putGame(localGame());
    await store.appendEvent(gameId, gameStart(gameId, 0));
    await store.appendEvent(gameId, gameStart(gameId, 1));
    await store.markFailed(gameId, 1, {
      status: 409,
      message: "rejected",
      at: "2026-04-12T00:00:00.000Z",
    });

    expect(await offlineDataCounts(store)).toEqual({
      games: 1,
      pending: 1,
      failed: 1,
    });
  });

  it("clears games, events and sync cursors", async () => {
    const store = new MemoryGameStore();
    await store.putGame(localGame());
    await store.appendEvent(gameId, gameStart(gameId, 0));
    await store.putSyncMeta({
      gameId,
      lastServerSeq: 1,
      lastServerAt: null,
      attempts: 0,
      nextAttemptAt: null,
      lastError: null,
    });

    await clearOfflineData(store);

    expect(await store.listGames()).toEqual([]);
    expect(await store.listEvents(gameId)).toEqual([]);
    expect(await store.getSyncMeta(gameId)).toBeNull();
    expect(await offlineDataCounts(store)).toEqual({
      games: 0,
      pending: 0,
      failed: 0,
    });
  });
});
