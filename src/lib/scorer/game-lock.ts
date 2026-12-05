"use client";

import { useEffect, useState } from "react";

export type GameLockState = "checking" | "owner" | "readOnly";

export const SCORE_LOCK_PREFIX = "olb-score-game:";
export const SCORE_TAB_CHANNEL_PREFIX = "olb-score-tab:";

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

    if (typeof navigator !== "undefined" && navigator.locks?.request) {
      navigator.locks
        .request(
          `${SCORE_LOCK_PREFIX}${gameId}`,
          { ifAvailable: true },
          async (lock) => {
            if (cancelled) return;
            if (!lock) {
              setState("readOnly");
              return;
            }
            setState("owner");
            await new Promise<void>((resolve) => {
              release = resolve;
            });
          },
        )
        .catch(fallback);
    } else {
      fallback();
    }

    return () => {
      cancelled = true;
      release?.();
      channel?.close();
    };
  }, [gameId]);

  if (!gameId) return "owner";
  return lock.id === gameId ? lock.state : "checking";
}
