"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useI18n } from "@/components/i18n-provider";
import {
  SCORE_OFFLINE_SHELL_EVENT,
  SCORE_OFFLINE_SHELL_MARKER,
  scoreCacheName,
} from "@/lib/score";

/**
 * Explains the offline state. The worker leaves a marker in the shell cache
 * when it had to serve the cached `/score` home instead of the requested game,
 * which only happens when that game was never opened online on this device.
 * The marker also covers the case where the worker message arrives before this
 * component mounts.
 */
function subscribeOnline(onChange: () => void): () => void {
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);
  return () => {
    window.removeEventListener("online", onChange);
    window.removeEventListener("offline", onChange);
  };
}

const onlineSnapshot = () => navigator.onLine;
const onlineServerSnapshot = () => true;

async function consumeShellMarker(): Promise<boolean> {
  if (typeof caches === "undefined") return false;

  try {
    const cache = await caches.open(scoreCacheName());
    const markerUrl = new URL(SCORE_OFFLINE_SHELL_MARKER, location.origin).href;
    const marker = await cache.match(markerUrl);
    if (!marker) return false;
    await cache.delete(markerUrl);
    return true;
  } catch {
    return false;
  }
}

export function ScoreOfflineNotice() {
  const { t } = useI18n();
  const online = useSyncExternalStore(subscribeOnline, onlineSnapshot, onlineServerSnapshot);
  const offline = !online;
  const [shellFallback, setShellFallback] = useState(false);

  useEffect(() => {
    const worker = "serviceWorker" in navigator ? navigator.serviceWorker : null;
    let mounted = true;

    function goOnline() {
      setShellFallback(false);
    }

    function onWorkerMessage(event: MessageEvent) {
      if (event.data?.type === SCORE_OFFLINE_SHELL_EVENT) setShellFallback(true);
    }

    window.addEventListener("online", goOnline);
    worker?.addEventListener("message", onWorkerMessage);

    // `navigator.onLine` stays true when the network is unreachable, so the
    // marker is the reliable signal for an offline shell fallback.
    void consumeShellMarker().then((fellBack) => {
      if (mounted && fellBack) setShellFallback(true);
    });

    return () => {
      mounted = false;
      window.removeEventListener("online", goOnline);
      worker?.removeEventListener("message", onWorkerMessage);
    };
  }, []);

  if (!offline && !shellFallback) return null;

  return (
    <div
      role="status"
      className="border-b border-gold bg-band px-margin py-space-sm font-body text-body-sm text-band-ink"
    >
      {shellFallback
        ? t("scorer.offline.shellFallback")
        : t("scorer.offline.playing")}
    </div>
  );
}
