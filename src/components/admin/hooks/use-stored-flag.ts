"use client";

import { useCallback, useSyncExternalStore } from "react";

const listeners = new Set<() => void>();

function notify() {
  for (const listener of listeners) listener();
}

/**
 * Reads a boolean flag stored in localStorage without a state-setting effect.
 * The server snapshot is always false, so hydration stays stable and a stored
 * flag is applied right after hydration.
 */
export function useStoredFlag(key: string): [boolean, () => void] {
  const subscribe = useCallback(
    (onChange: () => void) => {
      listeners.add(onChange);
      const onStorage = (event: StorageEvent) => {
        if (event.key === key) onChange();
      };
      window.addEventListener("storage", onStorage);
      return () => {
        listeners.delete(onChange);
        window.removeEventListener("storage", onStorage);
      };
    },
    [key],
  );

  const value = useSyncExternalStore(
    subscribe,
    () => {
      try {
        return window.localStorage.getItem(key) === "1";
      } catch {
        return false;
      }
    },
    () => false,
  );

  const set = useCallback(() => {
    try {
      window.localStorage.setItem(key, "1");
    } catch {
      // Storage can be unavailable in private mode; dismiss for this render.
    }
    notify();
  }, [key]);

  return [value, set];
}
