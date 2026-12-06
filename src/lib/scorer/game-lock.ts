"use client";

import { useEffect, useState } from "react";

export type GameLockState = "checking" | "owner" | "readOnly";

export const SCORE_LOCK_PREFIX = "olb-score-game:";
export const SCORE_TAB_CHANNEL_PREFIX = "olb-score-tab:";

/**
 * Route changes inside one document (setup to scoring) release the Web Lock
 * after the new route has already asked for it. Remember that this document
 * held the lock so the new route can wait for the teardown instead of opening
 * read-only against itself. Other tabs have their own module state.
 */
const ownedGames = new Set<string>();
const LOCK_RETRY_MS = 100;
const LOCK_RETRY_WINDOW_MS = 2_500;

/**
 * One tab per game. Web Locks are the primary mechanism; a BroadcastChannel
 * handshake covers browsers without it. A tab that cannot prove ownership
 * opens read-only, which is safer than two tabs double-scoring.
 */
export function useGameLock(gameId: string | null): GameLockState {
  // Keep the state paired with the id it belongs to. Navigating from one
  // game route to another can reuse the component, and the previous "owner"
  // must never leak into the ownership check of the next game.
  const [lock, setLock] = useState<{ id: string | null; state: GameLockState }>({
    id: gameId,
    state: gameId ? "checking" : "owner",
  });

  useEffect(() => {
    if (!gameId) return;

    const setState = (next: GameLockState) => setLock({ id: gameId, state: next });
    let cancelled = false;
    let release: (() => void) | null = null;
    let channel: BroadcastChannel | null = null;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;
    const retryDeadline = Date.now() + LOCK_RETRY_WINDOW_MS;

    const fallback = () => {
      if (typeof BroadcastChannel === "undefined") {
        setState("owner");
        return;
      }

      channel = new BroadcastChannel(`${SCORE_TAB_CHANNEL_PREFIX}${gameId}`);
      let owned = false;
      let timer: ReturnType<typeof setTimeout> | null = null;
      const tab =
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `${Math.random()}`;

      const claim = () => {
        if (owned || cancelled) return;
        owned = true;
        if (timer) clearTimeout(timer);
        setState("owner");
      };
      const yieldToOther = () => {
        if (owned || cancelled) return;
        if (timer) clearTimeout(timer);
        setState("readOnly");
      };

      channel.onmessage = (message: MessageEvent) => {
        const data = message.data as
          | { type?: string; from?: string }
          | undefined;
        if (data?.type === "probe" && data.from !== tab) {
          if (owned) {
            channel?.postMessage({ type: "held", from: tab });
          } else {
            // Simultaneous probes race deterministically on the id instead
            // of both tabs claiming ownership after the timeout.
            channel?.postMessage({ type: "contend", from: tab });
          }
          return;
        }
        if (data?.type === "contend" && data.from && data.from !== tab) {
          if (tab < data.from) claim();
          else yieldToOther();
          return;
        }
        if (data?.type === "held" && data.from !== tab) yieldToOther();
      };

      channel.postMessage({ type: "probe", from: tab });
      timer = setTimeout(claim, 300);
    };

    if (typeof navigator !== "undefined" && navigator.locks) {
      const locks = navigator.locks;
      const requestLock = () => {
        locks
          .request(
            `${SCORE_LOCK_PREFIX}${gameId}`,
            { ifAvailable: true },
            async (lock) => {
              if (cancelled) return;
              if (!lock) {
                // Setup and scoring are separate routes in the same document.
                // The score route can ask for the lock before setup's cleanup
                // releases it; wait for that teardown instead of staying
                // read-only against ourselves.
                if (ownedGames.has(gameId) && Date.now() < retryDeadline) {
                  retryTimer = setTimeout(requestLock, LOCK_RETRY_MS);
                } else {
                  setState("readOnly");
                }
                return;
              }
              ownedGames.add(gameId);
              setState("owner");
              await new Promise<void>((resolve) => {
                release = resolve;
              });
            },
          )
          .catch(fallback);
      };
      requestLock();
    } else {
      fallback();
    }

    return () => {
      cancelled = true;
      if (retryTimer) clearTimeout(retryTimer);
      release?.();
      channel?.close();
    };
  }, [gameId]);

  if (!gameId) return "owner";
  return lock.id === gameId ? lock.state : "checking";
}
