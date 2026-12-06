"use client";

import { parseEvent } from "@olb/contract";
import {
  canUndo as canUndoEvents,
  undoTargets,
  validateEvent,
  type GameState,
  type TeamSide,
} from "@olb/contract/domain";
import type { Event } from "@olb/contract/types";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Translate } from "@/lib/i18n/types";
import { clampOccurredAt } from "./clock";
import { foldStored, orderStoredEvents, renumberStored } from "./db";
import { gameEnd, voidEvent } from "./events";
import type { FinishReason } from "./finish";
import { fielderAt } from "./lineup";
import { localized, pluralKey } from "./messages";
import { recoverGame } from "./recovery";
import { checkRemoteActivity, remoteAheadOfLog } from "./remote";
import { isFinished } from "./score-page";
import { localStore } from "./store";
import { syncGame } from "./sync";
import type { Lineup, LocalGame, StoredEvent } from "./types";

export interface GameSnapshot {
  game: LocalGame;
  events: StoredEvent[];
  state: GameState;
  pending: number;
  failed: number;
}

export type RemoteNotice = "imported" | "blocked" | null;

function messageFor(caught: unknown, t?: Translate): string {
  if (caught instanceof Error && caught.message.trim() !== "") {
    return caught.message;
  }
  return localized(
    t,
    "scorer.score.saveError",
    "No pudimos guardar la jugada. Inténtalo de nuevo.",
  );
}

async function readSnapshot(gameId: string): Promise<GameSnapshot | null> {
  const store = localStore();
  const game = await store.getGame(gameId);
  if (!game) return null;

  const events = await store.listEvents(gameId);
  const pending = (await store.pendingEvents(gameId)).length;
  const failed = (await store.failedEvents(gameId)).length;
  return { game, events, state: foldStored(events), pending, failed };
}

/**
 * The live game the scoring screen works from. Every write goes to the local
 * append-only log first; the projection is always re-folded from IndexedDB,
 * so a reload and a fresh tap see the same state.
 *
 * `locked` keeps a second tab read-only: the hook still reads and renders the
 * log but refuses every write.
 */
export function useGame(gameId: string, t?: Translate, locked = false) {
  const [game, setGame] = useState<LocalGame | null>(null);
  const [events, setEvents] = useState<StoredEvent[]>([]);
  const [state, setState] = useState<GameState | null>(null);
  const [pending, setPending] = useState(0);
  const [failed, setFailed] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [recovered, setRecovered] = useState(0);
  const [remoteNotice, setRemoteNotice] = useState<RemoteNotice>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const commit = useCallback((snapshot: GameSnapshot) => {
    if (!mounted.current) return;
    setGame(snapshot.game);
    setEvents(snapshot.events);
    setState(snapshot.state);
    setPending(snapshot.pending);
    setFailed(snapshot.failed);
  }, []);

  const reload = useCallback(async (): Promise<GameSnapshot | null> => {
    if (!gameId) return null;
    const snapshot = await readSnapshot(gameId);
    if (snapshot) commit(snapshot);
    return snapshot;
  }, [commit, gameId]);

  // A sync drain marks events as synced outside this hook. Re-read the local
  // snapshot so `pending`, the outbox status and the public preview agree.
  useEffect(() => {
    const handleSync = () => {
      void reload();
    };
    const handleClear = () => {
      void reload();
    };
    window.addEventListener("olb-sync-complete", handleSync);
    window.addEventListener("olb-local-data-cleared", handleClear);
    return () => {
      window.removeEventListener("olb-sync-complete", handleSync);
      window.removeEventListener("olb-local-data-cleared", handleClear);
    };
  }, [reload]);

  const pullRemote = useCallback(
    async (options: { force?: boolean } = {}): Promise<void> => {
      if (!gameId || locked) return;
      const store = localStore();
      if (!options.force) {
        const events = await store.listEvents(gameId);
        if (isFinished(foldStored(events).status)) return;
      }
      const result = await checkRemoteActivity(store, gameId).catch(
        () => null,
      );
      if (!result) return;
      if (result.imported > 0) {
        setRecovered((current) => current + result.imported);
        setRemoteNotice("imported");
        await reload();
      } else if (result.blocked) {
        setRemoteNotice("blocked");
      }
    },
    [gameId, locked, reload],
  );

  // Another device may be scoring the same game. A focus/online check pulls
  // its events when the outbox is empty; offline it is a no-op.
  useEffect(() => {
    if (!gameId || locked) return;
    const onFocus = () => void pullRemote();
    const onOnline = () => void pullRemote();
    window.addEventListener("focus", onFocus);
    window.addEventListener("online", onOnline);
    return () => {
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("online", onOnline);
    };
  }, [gameId, locked, pullRemote]);

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      await Promise.resolve();
      if (cancelled) return;
      setLoading(true);
      setRecovered(0);
      let recoveryError: string | null = null;

      try {
        if (!gameId) {
          if (!cancelled) {
            setError(localized(t, "scorer.score.gameNotFound", "No encontramos ese juego."));
          }
          return;
        }

        const local = await readSnapshot(gameId);
        if (!local || local.events.length === 0) {
          try {
            const recovery = await recoverGame(gameId, undefined, t);
            if (!cancelled && recovery.imported > 0) {
              setRecovered(recovery.imported);
            }
          } catch (caught) {
            recoveryError =
              caught instanceof Error && caught.message.trim() !== ""
                ? caught.message
                : localized(
                    t,
                    "scorer.recovery.error",
                    "No pudimos recuperar el juego del servidor.",
                  );
          }
        }

        const snapshot = await readSnapshot(gameId);
        if (cancelled) return;
        if (!snapshot) {
          setError(
            recoveryError ??
              localized(t, "scorer.score.gameNotFound", "No encontramos ese juego."),
          );
          return;
        }
        commit(snapshot);
        setError(recoveryError);
        if (snapshot.pending === 0) void pullRemote();
      } catch {
        if (!cancelled) {
          setError(
            localized(
              t,
              "scorer.score.openError",
              "No pudimos abrir el juego en este dispositivo.",
            ),
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [commit, gameId, pullRemote, t]);

  const write = useCallback(
    async (
      event: Event,
      updateGame?: (game: LocalGame) => LocalGame,
    ): Promise<GameSnapshot | null> => {
      if (!gameId) return null;
      if (locked) {
        setError(
          localized(
            t,
            "scorer.lock.readOnly",
            "Otra pestaña está anotando este juego. Esta pestaña es de solo lectura.",
          ),
        );
        return null;
      }
      setBusy(true);
      setError(null);

      try {
        const store = localStore();
        let current = await store.listEvents(gameId);

        // Known server gap: another device scored and this tab has no outbox.
        // Pull before appending; offline or a failed check falls through to
        // local scoring.
        const meta = await store.getSyncMeta(gameId);
        const hasPending = current.some((entry) => entry.status === "pending");
        if (!hasPending && remoteAheadOfLog(current, meta)) {
          await pullRemote();
          current = await store.listEvents(gameId);
        }

        const next =
          current.reduce((max, entry) => Math.max(max, entry.localSeq), -1) + 1;
        // Clamp against fold order, not insertion order: imported remote
        // events can arrive after later local entries.
        const parsed = clampOccurredAt(
          orderStoredEvents(current),
          parseEvent({ ...event, seq: next }),
        );
        const currentState = foldStored(current);
        const check = validateEvent(currentState, parsed);
        if (!check.ok) {
          throw new Error(
            localized(
              t,
              "scorer.score.validationError",
              "El evento no coincide con el marcador; no se guardó.",
            ),
          );
        }

        if (updateGame) {
          const game = await store.getGame(gameId);
          if (!game) throw new Error("Game not found");
          await store.putGameAndAppendEvents(updateGame(game), [parsed]);
        } else {
          await store.appendEvent(gameId, parsed);
        }

        const snapshot = await readSnapshot(gameId);
        if (snapshot) {
          commit(snapshot);
          if (typeof window !== "undefined") {
            window.dispatchEvent(new Event("olb-local-change"));
          }
        }
        return snapshot;
      } catch (caught) {
        if (mounted.current) setError(messageFor(caught, t));
        return null;
      } finally {
        if (mounted.current) setBusy(false);
      }
    },
    [commit, gameId, locked, pullRemote, t],
  );

  const append = useCallback(
    (event: Event) => write(event),
    [write],
  );

  /**
   * Appends a play and updates the game record (lineups, for example) in the
   * same IndexedDB transaction. The UI never observes one without the other.
   */
  const appendWithGame = useCallback(
    (event: Event, updateGame: (game: LocalGame) => LocalGame) =>
      write(event, updateGame),
    [write],
  );

  const undo = useCallback(async (): Promise<GameSnapshot | null> => {
    if (!gameId) return null;
    try {
      const store = localStore();
      const current = await store.listEvents(gameId);
      const targets = undoTargets(renumberStored(current));
      if (targets.length === 0) return null;

      let snapshot: GameSnapshot | null = null;
      for (const target of targets) {
        snapshot = await append(
          voidEvent(
            gameId,
            target.seq,
            { id: target.id, seq: target.seq },
            "data_entry",
          ),
        );
        if (!snapshot) return null;
      }
      return snapshot;
    } catch (caught) {
      if (mounted.current) setError(messageFor(caught, t));
      return null;
    }
  }, [append, gameId, t]);

  const finish = useCallback(
    async (reason: FinishReason = "completed"): Promise<GameSnapshot | null> => {
      if (!gameId) return null;
      try {
        const snapshot = await readSnapshot(gameId);
        if (!snapshot) {
          setError(localized(t, "scorer.score.gameNotFound", "No encontramos ese juego."));
          return null;
        }

        const appended = await append(
          gameEnd(gameId, 0, {
            reason,
            finalScore: { ...snapshot.state.score },
          }),
        );
        if (!appended) return null;

        // The API re-validates the reason against the same rules. Pushing the
        // outbox now surfaces a rejection (a race with another device, for
        // example) instead of leaving the game final without a word. Offline
        // the append stays pending, as every other play does.
        if (typeof navigator === "undefined" || navigator.onLine !== false) {
          try {
            const result = await syncGame(localStore(), gameId, t);
            if (result.error && !result.offline) {
              if (mounted.current) setError(result.error);
              return null;
            }
          } catch (caught) {
            if (mounted.current) setError(messageFor(caught, t));
            return null;
          }
        }

        return appended;
      } catch (caught) {
        if (mounted.current) setError(messageFor(caught, t));
        return null;
      }
    },
    [append, gameId, t],
  );

  const battingSide: TeamSide = state?.battingTeam ?? "away";
  const plateAppearances = state?.plateAppearances[battingSide] ?? 0;
  const fieldingSide: TeamSide = battingSide === "home" ? "away" : "home";

  const battingLineup: Lineup | null = game
    ? battingSide === "home"
      ? game.lineups.home
      : game.lineups.away
    : null;
  const fieldingLineup: Lineup | null = game
    ? fieldingSide === "home"
      ? game.lineups.home
      : game.lineups.away
    : null;

  const batter =
    battingLineup && state?.batter
      ? (battingLineup.players.find((player) => player.id === state.batter) ?? null)
      : null;
  // With a DH the pitcher is not in the batting order, so the roster is the
  // only place that still has his name. The lineup keeps his id either way.
  const rosterPitcher =
    game?.rosters?.[fieldingSide]?.find(
      (player) => player.id === fieldingLineup?.pitcherId,
    ) ?? null;
  const pitcher = fieldingLineup
    ? (fieldingLineup.players.find((player) => player.id === fieldingLineup.pitcherId) ??
      fielderAt(fieldingLineup, "1") ??
      (rosterPitcher
        ? {
            id: rosterPitcher.id,
            name: rosterPitcher.name,
            position: "1" as const,
            battingSlot: 0,
          }
        : null))
    : null;

  const hasSetup =
    events.some((entry) => entry.event.type === "game.start") &&
    events.some((entry) => entry.event.type === "lineup.set");

  const recoveryNote =
    recovered > 0
      ? localized(
          t,
          "scorer.recovery.imported",
          `Juego recuperado del servidor: ${recovered} ${
            recovered === 1 ? "jugada" : "jugadas"
          }`,
          {
            count: recovered,
            plays: localized(
              t,
              pluralKey("scorer.recovery.plays", recovered),
              recovered === 1 ? "jugada" : "jugadas",
            ),
          },
        )
      : null;

  return {
    game,
    events,
    state,
    pending,
    failed,
    loading,
    busy,
    error,
    hasSetup,
    recovered,
    recoveryNote,
    remoteNotice,
    pullRemote,
    battingLineup,
    fieldingLineup,
    batter,
    pitcher,
    plateAppearances,
    canUndo: canUndoEvents(renumberStored(events)),
    append,
    appendWithGame,
    undo,
    finish,
    reload,
  };
}
