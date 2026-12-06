import { foldGame, type GameState } from "@olb/contract/domain";
import { clampOccurredAt } from "./clock";
import type { AnyEvent } from "./event";
import { voidEvent } from "./events";
import { normalizeRules } from "./rules";
import type {
  EventFailure,
  LocalGame,
  StoredEvent,
  SyncMeta,
} from "./types";

/** A game read from an older build has no `rules`; fill it before the UI sees it. */
function withRules(game: LocalGame): LocalGame {
  return { ...game, rules: normalizeRules(game.rules) };
}

function nextLocalSeq(keys: readonly IDBValidKey[]): number {
  return (
    keys.reduce<number>((max, key) => {
      const value = Array.isArray(key) ? Number(key[1]) : 0;
      return Number.isFinite(value) ? Math.max(max, value) : max;
    }, -1) + 1
  );
}

function localSeqAfter(events: readonly StoredEvent[]): number {
  return events.reduce((max, entry) => Math.max(max, entry.localSeq), -1) + 1;
}

/** Local, append-only log of one device. Sync reads the pending slice. */
export interface GameStore {
  putGame(game: LocalGame): Promise<void>;
  getGame(id: string): Promise<LocalGame | null>;
  listGames(): Promise<LocalGame[]>;
  appendEvent(gameId: string, event: AnyEvent): Promise<StoredEvent>;
  /** Appends a batch with consecutive local sequences in one transaction. */
  appendEvents(gameId: string, events: AnyEvent[]): Promise<StoredEvent[]>;
  /**
   * Writes the game record and its new events in one transaction. Setup uses
   * it for game.start plus both lineups; substitution uses it for the event
   * and the lineup update.
   */
  putGameAndAppendEvents(
    game: LocalGame,
    events: AnyEvent[],
  ): Promise<StoredEvent[]>;
  listEvents(gameId: string): Promise<StoredEvent[]>;
  pendingEvents(gameId: string): Promise<StoredEvent[]>;
  failedEvents(gameId: string): Promise<StoredEvent[]>;
  markSynced(gameId: string, localSeq: number, serverEvent: AnyEvent): Promise<void>;
  /** Marks a non-retryable rejection as terminal; it leaves the outbox. */
  markFailed(
    gameId: string,
    localSeq: number,
    failure: EventFailure,
  ): Promise<void>;
  /** Returns a rejected event to the outbox for another attempt. */
  retryFailedEvent(gameId: string, localSeq: number): Promise<void>;
  /**
   * Removes a failed event from the local projection by appending a local-only
   * void amendment. The amendment is never uploaded: the server never stored
   * the failed target, so it would reject the reference. Later local events
   * keep their order and become the next sync concern.
   */
  discardFailedEvent(
    gameId: string,
    localSeq: number,
  ): Promise<{ voided: boolean }>;
  /**
   * Appends server events this device has not seen as already synced, after the
   * current local maximum. Events already present (by `id`) are skipped, so a
   * second recovery imports nothing. Returns the number of events imported.
   */
  importSyncedEvents(gameId: string, events: AnyEvent[]): Promise<number>;
  getSyncMeta(gameId: string): Promise<SyncMeta | null>;
  putSyncMeta(meta: SyncMeta): Promise<void>;
  /** Deletes every local game, event and sync cursor. Used by logout. */
  clear(): Promise<void>;
}

/** Test double with the same ordering rules as the IndexedDB store. */
export class MemoryGameStore implements GameStore {
  private readonly games = new Map<string, LocalGame>();
  private readonly events = new Map<string, StoredEvent[]>();
  private readonly sync = new Map<string, SyncMeta>();

  async putGame(game: LocalGame): Promise<void> {
    this.games.set(game.id, structuredClone(withRules(game)));
  }

  async getGame(id: string): Promise<LocalGame | null> {
    const game = this.games.get(id);
    return game ? structuredClone(withRules(game)) : null;
  }

  async listGames(): Promise<LocalGame[]> {
    return Array.from(this.games.values(), (game) => structuredClone(withRules(game)));
  }

  async appendEvent(gameId: string, event: AnyEvent): Promise<StoredEvent> {
    const [stored] = await this.appendEvents(gameId, [event]);
    return stored!;
  }

  async appendEvents(
    gameId: string,
    events: AnyEvent[],
  ): Promise<StoredEvent[]> {
    const list = this.events.get(gameId) ?? [];
    let localSeq = localSeqAfter(list);
    const stored = events.map((event) => ({
      gameId,
      localSeq: localSeq++,
      status: "pending" as const,
      event: structuredClone(event),
    }));
    list.push(...stored);
    this.events.set(gameId, list);
    return structuredClone(stored);
  }

  async putGameAndAppendEvents(
    game: LocalGame,
    events: AnyEvent[],
  ): Promise<StoredEvent[]> {
    // The in-memory store has no transactions; both writes happen after all
    // validation, so a caller never observes a half-written game.
    this.games.set(game.id, structuredClone(withRules(game)));
    return this.appendEvents(game.id, events);
  }

  async listEvents(gameId: string): Promise<StoredEvent[]> {
    return (this.events.get(gameId) ?? [])
      .slice()
      .sort((a, b) => a.localSeq - b.localSeq)
      .map((entry) => structuredClone(entry));
  }

  async pendingEvents(gameId: string): Promise<StoredEvent[]> {
    return (await this.listEvents(gameId)).filter((entry) => entry.status === "pending");
  }

  async failedEvents(gameId: string): Promise<StoredEvent[]> {
    return (await this.listEvents(gameId)).filter((entry) => entry.status === "failed");
  }

  async markSynced(gameId: string, localSeq: number, serverEvent: AnyEvent): Promise<void> {
    const list = this.events.get(gameId) ?? [];
    const index = list.findIndex((entry) => entry.localSeq === localSeq);
    if (index === -1) {
      throw new Error(`No existe el evento local ${gameId}#${localSeq}.`);
    }
    const current = list[index]!;
    list[index] = {
      ...current,
      status: "synced",
      event: structuredClone(serverEvent),
    };
    this.events.set(gameId, list);
  }

  async markFailed(
    gameId: string,
    localSeq: number,
    failure: EventFailure,
  ): Promise<void> {
    const list = this.events.get(gameId) ?? [];
    const index = list.findIndex((entry) => entry.localSeq === localSeq);
    if (index === -1) {
      throw new Error(`No existe el evento local ${gameId}#${localSeq}.`);
    }
    list[index] = {
      ...list[index]!,
      status: "failed",
      failure: structuredClone(failure),
    };
    this.events.set(gameId, list);
  }

  async retryFailedEvent(gameId: string, localSeq: number): Promise<void> {
    const list = this.events.get(gameId) ?? [];
    const target = list.find((entry) => entry.localSeq === localSeq);
    if (!target || target.status !== "failed") {
      throw new Error(`No existe un evento rechazado ${gameId}#${localSeq}.`);
    }
    target.status = "pending";
    delete target.failure;
  }

  async discardFailedEvent(
    gameId: string,
    localSeq: number,
  ): Promise<{ voided: boolean }> {
    const list = this.events.get(gameId) ?? [];
    const target = list.find((entry) => entry.localSeq === localSeq);
    if (!target || target.status !== "failed") {
      throw new Error(`No existe un evento rechazado ${gameId}#${localSeq}.`);
    }

    target.status = "discarded";
    const next = localSeqAfter(list);
    const amendment = clampOccurredAt(
      orderStoredEvents(list),
      voidEvent(
        gameId,
        next,
        { id: target.event.id, seq: localSeq },
        "data_entry",
        "local discard of a rejected event",
      ),
    );
    list.push({
      gameId,
      localSeq: next,
      status: "local",
      event: structuredClone(amendment),
    });
    this.events.set(gameId, list);
    return { voided: true };
  }

  async importSyncedEvents(gameId: string, events: AnyEvent[]): Promise<number> {
    const list = this.events.get(gameId) ?? [];
    const known = new Set(list.map((entry) => entry.event.id));
    let localSeq = localSeqAfter(list);
    let imported = 0;

    for (const event of events) {
      if (known.has(event.id)) continue;
      known.add(event.id);
      list.push({
        gameId,
        localSeq: localSeq++,
        status: "synced",
        event: structuredClone(event),
      });
      imported += 1;
    }

    if (imported > 0) this.events.set(gameId, list);
    return imported;
  }

  async getSyncMeta(gameId: string): Promise<SyncMeta | null> {
    const meta = this.sync.get(gameId);
    return meta ? structuredClone(meta) : null;
  }

  async putSyncMeta(meta: SyncMeta): Promise<void> {
    this.sync.set(meta.gameId, structuredClone(meta));
  }

  async clear(): Promise<void> {
    this.games.clear();
    this.events.clear();
    this.sync.clear();
  }
}

export const SCORER_DB_NAME = "olb-scorer";
export const SCORER_DB_VERSION = 2;
const GAMES_STORE = "games";
const EVENTS_STORE = "events";
const SYNC_STORE = "sync";

export interface ScorerMigration {
  version: number;
  up(db: IDBDatabase, transaction: IDBTransaction): void;
}

/**
 * Ordered schema migrations. IndexedDB runs them in one version change
 * transaction; adding a version never rewrites the stores it does not touch.
 */
export const SCORER_MIGRATIONS: readonly ScorerMigration[] = [
  {
    version: 1,
    up(db) {
      if (!db.objectStoreNames.contains(GAMES_STORE)) {
        db.createObjectStore(GAMES_STORE, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(EVENTS_STORE)) {
        const events = db.createObjectStore(EVENTS_STORE, {
          keyPath: ["gameId", "localSeq"],
        });
        events.createIndex("byGame", "gameId");
        events.createIndex("byStatus", ["gameId", "status"]);
      }
    },
  },
  {
    version: 2,
    up(db) {
      // Failed/backoff bookkeeping and the multi-device cursor live apart from
      // the game so a sync drain does not rewrite the roster record.
      if (!db.objectStoreNames.contains(SYNC_STORE)) {
        db.createObjectStore(SYNC_STORE, { keyPath: "gameId" });
      }
    },
  },
];

/** Runs every migration newer than the database version being upgraded. */
export function upgradeScorerDatabase(
  db: IDBDatabase,
  transaction: IDBTransaction,
  oldVersion: number,
): void {
  for (const migration of SCORER_MIGRATIONS) {
    if (migration.version > oldVersion) migration.up(db, transaction);
  }
}

function request<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function transactionDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error ?? new Error("Transacción de IndexedDB abortada."));
  });
}

function openDatabase(name: string): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(name, SCORER_DB_VERSION);

    req.onupgradeneeded = (event) => {
      upgradeScorerDatabase(
        req.result,
        req.transaction!,
        event.oldVersion,
      );
    };

    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

/**
 * Browser store. `status` stays a string because IndexedDB cannot index a
 * boolean key; `byStatus` serves both the pending outbox and the failed list.
 */
export class IndexedDbGameStore implements GameStore {
  private db: Promise<IDBDatabase> | null = null;

  constructor(private readonly dbName: string = SCORER_DB_NAME) {}

  private database(): Promise<IDBDatabase> {
    this.db ??= openDatabase(this.dbName);
    return this.db;
  }

  async putGame(game: LocalGame): Promise<void> {
    const db = await this.database();
    const tx = db.transaction(GAMES_STORE, "readwrite");
    const done = transactionDone(tx);
    tx.objectStore(GAMES_STORE).put(withRules(game));
    await done;
  }

  async getGame(id: string): Promise<LocalGame | null> {
    const db = await this.database();
    const tx = db.transaction(GAMES_STORE, "readonly");
    const done = transactionDone(tx);
    const game = await request<LocalGame | undefined>(
      tx.objectStore(GAMES_STORE).get(id),
    );
    await done;
    return game ? withRules(game) : null;
  }

  async listGames(): Promise<LocalGame[]> {
    const db = await this.database();
    const tx = db.transaction(GAMES_STORE, "readonly");
    const done = transactionDone(tx);
    const games = await request<LocalGame[]>(tx.objectStore(GAMES_STORE).getAll());
    await done;
    return games.map(withRules);
  }

  async appendEvent(gameId: string, event: AnyEvent): Promise<StoredEvent> {
    const [stored] = await this.appendEvents(gameId, [event]);
    return stored!;
  }

  async appendEvents(
    gameId: string,
    events: AnyEvent[],
  ): Promise<StoredEvent[]> {
    const db = await this.database();
    const tx = db.transaction(EVENTS_STORE, "readwrite");
    const done = transactionDone(tx);
    const store = tx.objectStore(EVENTS_STORE);

    const keys = await request<IDBValidKey[]>(
      store.index("byGame").getAllKeys(IDBKeyRange.only(gameId)),
    );
    let localSeq = nextLocalSeq(keys);
    const stored = events.map((event) => ({
      gameId,
      localSeq: localSeq++,
      status: "pending" as const,
      event,
    }));
    for (const entry of stored) store.put(entry);

    await done;
    return stored;
  }

  async putGameAndAppendEvents(
    game: LocalGame,
    events: AnyEvent[],
  ): Promise<StoredEvent[]> {
    const db = await this.database();
    const tx = db.transaction([GAMES_STORE, EVENTS_STORE], "readwrite");
    const done = transactionDone(tx);
    const eventStore = tx.objectStore(EVENTS_STORE);

    const keys = await request<IDBValidKey[]>(
      eventStore.index("byGame").getAllKeys(IDBKeyRange.only(game.id)),
    );
    let localSeq = nextLocalSeq(keys);
    const stored = events.map((event) => ({
      gameId: game.id,
      localSeq: localSeq++,
      status: "pending" as const,
      event,
    }));

    tx.objectStore(GAMES_STORE).put(withRules(game));
    for (const entry of stored) eventStore.put(entry);

    await done;
    return stored;
  }

  async listEvents(gameId: string): Promise<StoredEvent[]> {
    const db = await this.database();
    const tx = db.transaction(EVENTS_STORE, "readonly");
    const done = transactionDone(tx);
    const events = await request<StoredEvent[]>(
      tx.objectStore(EVENTS_STORE).index("byGame").getAll(IDBKeyRange.only(gameId)),
    );
    await done;
    return events.sort((a, b) => a.localSeq - b.localSeq);
  }

  async pendingEvents(gameId: string): Promise<StoredEvent[]> {
    return this.byStatus(gameId, "pending");
  }

  async failedEvents(gameId: string): Promise<StoredEvent[]> {
    return this.byStatus(gameId, "failed");
  }

  private async byStatus(
    gameId: string,
    status: StoredEvent["status"],
  ): Promise<StoredEvent[]> {
    const db = await this.database();
    const tx = db.transaction(EVENTS_STORE, "readonly");
    const done = transactionDone(tx);
    const events = await request<StoredEvent[]>(
      tx
        .objectStore(EVENTS_STORE)
        .index("byStatus")
        .getAll(IDBKeyRange.only([gameId, status])),
    );
    await done;
    return events.sort((a, b) => a.localSeq - b.localSeq);
  }

  async markSynced(gameId: string, localSeq: number, serverEvent: AnyEvent): Promise<void> {
    await this.updateEvent(gameId, localSeq, (stored) => ({
      ...stored,
      status: "synced",
      event: serverEvent,
    }));
  }

  async markFailed(
    gameId: string,
    localSeq: number,
    failure: EventFailure,
  ): Promise<void> {
    await this.updateEvent(gameId, localSeq, (stored) => ({
      ...stored,
      status: "failed",
      failure,
    }));
  }

  async retryFailedEvent(gameId: string, localSeq: number): Promise<void> {
    await this.updateEvent(gameId, localSeq, (stored) => {
      if (stored.status !== "failed") {
        throw new Error(`No existe un evento rechazado ${gameId}#${localSeq}.`);
      }
      const retried = { ...stored, status: "pending" as const };
      delete retried.failure;
      return retried;
    });
  }

  private async updateEvent(
    gameId: string,
    localSeq: number,
    update: (stored: StoredEvent) => StoredEvent,
  ): Promise<void> {
    const db = await this.database();
    const tx = db.transaction(EVENTS_STORE, "readwrite");
    const done = transactionDone(tx);
    const store = tx.objectStore(EVENTS_STORE);

    const stored = await request<StoredEvent | undefined>(
      store.get([gameId, localSeq]),
    );
    if (!stored) {
      throw new Error(`No existe el evento local ${gameId}#${localSeq}.`);
    }

    store.put(update(stored));
    await done;
  }

  async discardFailedEvent(
    gameId: string,
    localSeq: number,
  ): Promise<{ voided: boolean }> {
    const db = await this.database();
    const tx = db.transaction(EVENTS_STORE, "readwrite");
    const done = transactionDone(tx);
    const store = tx.objectStore(EVENTS_STORE);

    const target = await request<StoredEvent | undefined>(
      store.get([gameId, localSeq]),
    );
    if (!target || target.status !== "failed") {
      throw new Error(`No existe un evento rechazado ${gameId}#${localSeq}.`);
    }

    const events = await request<StoredEvent[]>(
      store.index("byGame").getAll(IDBKeyRange.only(gameId)),
    );

    store.put({ ...target, status: "discarded" });
    const next = localSeqAfter(events);
    const amendment = clampOccurredAt(
      orderStoredEvents(events),
      voidEvent(
        gameId,
        next,
        { id: target.event.id, seq: localSeq },
        "data_entry",
        "local discard of a rejected event",
      ),
    );
    store.put({
      gameId,
      localSeq: next,
      status: "local",
      event: amendment,
    });

    await done;
    return { voided: true };
  }

  async importSyncedEvents(gameId: string, events: AnyEvent[]): Promise<number> {
    const db = await this.database();
    const tx = db.transaction(EVENTS_STORE, "readwrite");
    const done = transactionDone(tx);
    const store = tx.objectStore(EVENTS_STORE);

    const existing = await request<StoredEvent[]>(
      store.index("byGame").getAll(IDBKeyRange.only(gameId)),
    );
    const known = new Set(existing.map((entry) => entry.event.id));
    let localSeq = localSeqAfter(existing);
    let imported = 0;

    for (const event of events) {
      if (known.has(event.id)) continue;
      known.add(event.id);
      const stored: StoredEvent = {
        gameId,
        localSeq: localSeq++,
        status: "synced",
        event,
      };
      store.put(stored);
      imported += 1;
    }

    await done;
    return imported;
  }

  async getSyncMeta(gameId: string): Promise<SyncMeta | null> {
    const db = await this.database();
    const tx = db.transaction(SYNC_STORE, "readonly");
    const done = transactionDone(tx);
    const meta = await request<SyncMeta | undefined>(
      tx.objectStore(SYNC_STORE).get(gameId),
    );
    await done;
    return meta ?? null;
  }

  async putSyncMeta(meta: SyncMeta): Promise<void> {
    const db = await this.database();
    const tx = db.transaction(SYNC_STORE, "readwrite");
    const done = transactionDone(tx);
    tx.objectStore(SYNC_STORE).put(meta);
    await done;
  }

  async clear(): Promise<void> {
    const db = await this.database();
    const tx = db.transaction(
      [GAMES_STORE, EVENTS_STORE, SYNC_STORE],
      "readwrite",
    );
    const done = transactionDone(tx);
    tx.objectStore(GAMES_STORE).clear();
    tx.objectStore(EVENTS_STORE).clear();
    tx.objectStore(SYNC_STORE).clear();
    await done;
  }

  /** Closes the connection; tests use it between database names. */
  async close(): Promise<void> {
    if (!this.db) return;
    const db = await this.db;
    db.close();
    this.db = null;
  }
}

/**
 * Server order for synced events, append order for local pending ones. A
 * device may pull another device's events before its own outbox drains, so
 * local sequence alone cannot order the fold.
 */
export function orderStoredEvents(events: StoredEvent[]): StoredEvent[] {
  return [...events].sort((a, b) => {
    const aSynced = a.status === "synced";
    const bSynced = b.status === "synced";
    if (aSynced !== bSynced) return aSynced ? -1 : 1;
    return aSynced ? a.event.seq - b.event.seq : a.localSeq - b.localSeq;
  });
}

/**
 * The stored log as contract events, in fold order. Synced events keep the
 * server sequence so a projection matches the API's `lastSeq`; local entries
 * keep their local sequence when they are alone, or move after the synced
 * tail when both exist. Gaps are harmless: the fold only needs order.
 */
export function renumberStored(events: StoredEvent[]): AnyEvent[] {
  let cursor = 0;
  return orderStoredEvents(events).map(({ event, status }) => {
    const seq =
      status === "synced"
        ? event.seq
        : Math.max(cursor, event.seq);
    cursor = Math.max(cursor, seq + 1);
    return { ...event, seq };
  });
}

/**
 * The projection of a stored log. Every entry participates: a discarded failed
 * event is suppressed by the local void amendment appended with it, exactly
 * like a synced undo.
 */
export function foldStored(events: StoredEvent[]): GameState {
  return foldGame(renumberStored(events));
}
