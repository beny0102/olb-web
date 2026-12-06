import { beforeEach, describe, expect, it, vi } from "vitest";
import "fake-indexeddb/auto";
import { IDBFactory } from "fake-indexeddb";
import type { Event } from "@olb/contract/types";
import {
  IndexedDbGameStore,
  SCORER_DB_VERSION,
  foldStored,
  orderStoredEvents,
  renumberStored,
} from "../../src/lib/scorer/db";
import { gameStart, pitch } from "../../src/lib/scorer/events";
import { DEFAULT_RULES } from "../../src/lib/scorer/rules";
import type { LocalGame, StoredEvent } from "../../src/lib/scorer/types";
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

function samplePitch(seq: number): Event {
  return pitch(gameId, seq, {
    pitchNo: seq,
    batter: uuid7(),
    pitcher: uuid7(),
    count: { balls: 0, strikes: 0 },
    call: "B",
  });
}

function openV1(name: string): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(name, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      db.createObjectStore("games", { keyPath: "id" });
      const events = db.createObjectStore("events", {
        keyPath: ["gameId", "localSeq"],
      });
      events.createIndex("byGame", "gameId");
      events.createIndex("byStatus", ["gameId", "status"]);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function writeV1(db: IDBDatabase, event: Event): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(["games", "events"], "readwrite");
    tx.objectStore("games").put(localGame());
    tx.objectStore("events").put({ gameId, localSeq: 0, status: "pending", event });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

beforeEach(() => {
  vi.stubGlobal("indexedDB", new IDBFactory());
});

describe("IndexedDbGameStore", () => {
  it("writes a game and its events atomically and numbers them after the log", async () => {
    const store = new IndexedDbGameStore(`test-${uuid7()}`);
    await store.appendEvent(gameId, gameStart(gameId, 0));

    const game = localGame();
    const stored = await store.putGameAndAppendEvents(game, [
      samplePitch(1),
      samplePitch(2),
    ]);

    expect(stored.map((entry) => entry.localSeq)).toEqual([1, 2]);
    expect(stored.every((entry) => entry.status === "pending")).toBe(true);
    expect(await store.getGame(gameId)).toEqual(game);
    expect((await store.listEvents(gameId)).map((entry) => entry.localSeq)).toEqual([
      0, 1, 2,
    ]);
    await store.close();
  });

  it("orders synced events by server sequence and local events after them", () => {
    const synced = (seq: number): StoredEvent => ({
      gameId,
      localSeq: 0,
      status: "synced",
      event: samplePitch(seq),
    });
    const local: StoredEvent = {
      gameId,
      localSeq: 1,
      status: "pending",
      event: samplePitch(1),
    };
    const late: StoredEvent = {
      gameId,
      localSeq: 2,
      status: "failed",
      event: samplePitch(2),
    };

    expect(
      orderStoredEvents([late, local, synced(4), synced(3)]).map(
        (entry) => entry.status,
      ),
    ).toEqual(["synced", "synced", "pending", "failed"]);
    expect(
      orderStoredEvents([late, local, synced(4), synced(3)]).map(
        (entry) => entry.event.seq,
      ),
    ).toEqual([3, 4, 1, 2]);
  });

  it("folds imported server events before a later local pending event", async () => {
    const store = new IndexedDbGameStore(`test-${uuid7()}`);
    await store.putGame(localGame());
    await store.importSyncedEvents(gameId, [
      gameStart(gameId, 1),
      samplePitch(2),
    ]);
    await store.appendEvent(gameId, samplePitch(0));

    const events = await store.listEvents(gameId);
    expect(events.map((entry) => entry.status)).toEqual(["synced", "synced", "pending"]);
    expect(renumberStored(events).map((entry) => entry.seq)).toEqual([1, 2, 3]);
    expect(foldStored(events).lastSeq).toBe(3);
    await store.close();
  });

  it("marks terminal failures and discards them with a local amendment", async () => {
    const store = new IndexedDbGameStore(`test-${uuid7()}`);
    await store.putGame(localGame());
    await store.appendEvent(gameId, gameStart(gameId, 0));
    await store.appendEvent(gameId, samplePitch(1));

    await store.markFailed(gameId, 1, {
      status: 409,
      message: "El servidor rechazó la jugada.",
      serverMessage: "conflict",
      at: "2026-04-12T00:00:00.000Z",
    });

    expect((await store.failedEvents(gameId)).map((entry) => entry.localSeq)).toEqual([1]);
    expect((await store.pendingEvents(gameId)).map((entry) => entry.localSeq)).toEqual([0]);

    const discarded = await store.discardFailedEvent(gameId, 1);
    expect(discarded).toEqual({ voided: true });

    const events = await store.listEvents(gameId);
    expect(events.map((entry) => entry.status)).toEqual([
      "pending",
      "discarded",
      "local",
    ]);
    expect(events[2]?.event.type).toBe("amendment");
    expect(foldStored(events)).toMatchObject({ status: "live", lastSeq: 2 });
    expect(await store.failedEvents(gameId)).toHaveLength(0);
    await store.close();
  });

  it("returns a failed event to the outbox for a manual retry", async () => {
    const store = new IndexedDbGameStore(`test-${uuid7()}`);
    await store.putGame(localGame());
    await store.appendEvent(gameId, gameStart(gameId, 0));
    await store.appendEvent(gameId, samplePitch(1));
    await store.markFailed(gameId, 1, {
      status: 409,
      message: "El servidor rechazó la jugada.",
      at: "2026-04-12T00:00:00.000Z",
    });

    await store.retryFailedEvent(gameId, 1);

    expect(await store.failedEvents(gameId)).toHaveLength(0);
    expect((await store.pendingEvents(gameId)).map((entry) => entry.localSeq)).toEqual([0, 1]);
    const retried = (await store.listEvents(gameId)).find((entry) => entry.localSeq === 1);
    expect(retried).toMatchObject({ status: "pending" });
    expect(retried?.failure).toBeUndefined();
    await store.close();
  });

  it("keeps later local events when a failed event is discarded", async () => {
    const store = new IndexedDbGameStore(`test-${uuid7()}`);
    await store.putGame(localGame());
    await store.appendEvent(gameId, gameStart(gameId, 0));
    await store.appendEvent(gameId, samplePitch(1));
    await store.markFailed(gameId, 1, {
      status: 400,
      message: "El servidor rechazó la jugada.",
      at: "2026-04-12T00:00:00.000Z",
    });
    await store.appendEvent(gameId, samplePitch(2));

    expect((await store.pendingEvents(gameId)).map((entry) => entry.localSeq)).toEqual([
      0, 2,
    ]);
    expect(await store.discardFailedEvent(gameId, 1)).toEqual({ voided: true });

    const events = await store.listEvents(gameId);
    expect(events.map((entry) => [entry.localSeq, entry.status])).toEqual([
      [0, "pending"],
      [1, "discarded"],
      [2, "pending"],
      [3, "local"],
    ]);
    expect(events[3]?.event.type).toBe("amendment");
    expect(foldStored(events).status).toBe("live");
    await store.close();
  });

  it("upgrades a version 1 database and preserves its data", async () => {
    const name = `upgrade-${uuid7()}`;
    const v1 = await openV1(name);
    await writeV1(v1, gameStart(gameId, 0));
    v1.close();

    const store = new IndexedDbGameStore(name);
    expect(await store.getGame(gameId)).toEqual(localGame());
    expect(await store.listEvents(gameId)).toHaveLength(1);
    expect(await store.getSyncMeta(gameId)).toBeNull();

    await store.putSyncMeta({
      gameId,
      lastServerSeq: 4,
      lastServerAt: "2026-04-12T00:00:00.000Z",
      attempts: 0,
      nextAttemptAt: null,
      lastError: null,
    });
    expect(await store.getSyncMeta(gameId)).toMatchObject({ lastServerSeq: 4 });
    await store.close();

    const probe = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(name);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    expect(probe.version).toBe(SCORER_DB_VERSION);
    expect(probe.objectStoreNames.contains("sync")).toBe(true);
    probe.close();
  });
});
