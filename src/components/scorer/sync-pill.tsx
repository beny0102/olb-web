"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useI18n } from "@/components/i18n-provider";
import { SYNC_RESUME_EVENT } from "@/lib/scorer/config";
import { localStore } from "@/lib/scorer/store";
import { syncGame } from "@/lib/scorer/sync";

export interface SyncPillProps {
  /** Restrict the outbox to one game; absent means every local game. */
  gameId?: string;
}

interface Counts {
  pending: number;
  failed: number;
  total: number;
  /** Earliest stored retry, or null when nothing is backing off. */
  retryAt: number | null;
}

async function readCounts(gameId?: string): Promise<Counts> {
  const store = localStore();
  const games = gameId
    ? (await store.getGame(gameId))
      ? [{ id: gameId }]
      : []
    : (await store.listGames()).map((game) => ({ id: game.id }));

  let pending = 0;
  let failed = 0;
  let total = 0;
  let retryAt: number | null = null;

  for (const game of games) {
    const events = await store.listEvents(game.id);
    pending += events.filter((entry) => entry.status === "pending").length;
    failed += events.filter((entry) => entry.status === "failed").length;
    total += events.length;

    const meta = await store.getSyncMeta(game.id);
    if (meta?.nextAttemptAt) {
      retryAt =
        retryAt === null
          ? meta.nextAttemptAt
          : Math.min(retryAt, meta.nextAttemptAt);
    }
  }

  return { pending, failed, total, retryAt };
}

/**
 * The outbox status. `navigator.onLine` is only a hint: a failed request also
 * shows "Sin conexión". A terminal rejection shows a failed count and stays
 * put until the scorer resolves it; a retryable failure shows its backoff.
 */
export function SyncPill({ gameId }: SyncPillProps) {
  const { t } = useI18n();
  const [counts, setCounts] = useState<Counts>({
    pending: 0,
    failed: 0,
    total: 0,
    retryAt: null,
  });
  const [online, setOnline] = useState(() =>
    typeof navigator === "undefined" ? true : navigator.onLine,
  );
  const [failureOffline, setFailureOffline] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [paused, setPaused] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const inFlight = useRef(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    const timer = window.setInterval(() => setNow(Date.now()), 1_000);
    return () => {
      mounted.current = false;
      window.clearInterval(timer);
    };
  }, []);

  const refresh = useCallback(async () => {
    try {
      const next = await readCounts(gameId);
      if (mounted.current) setCounts(next);
    } catch {
      // A closed database shows up as a failed sync, not as a pill crash.
    }
  }, [gameId]);

  const runSync = useCallback(
    async (force = false) => {
      if (inFlight.current) return;

      const store = localStore();
      let targets: string[] = [];

      try {
        targets = gameId
          ? [gameId]
          : (await store.listGames()).map((game) => game.id);
        const current = await readCounts(gameId);
        if (current.pending === 0) {
          if (mounted.current) {
            setError(null);
            setFailureOffline(false);
            setPaused(false);
          }
          await refresh();
          return;
        }
      } catch {
        await refresh();
        return;
      }

      inFlight.current = true;
      if (mounted.current) {
        setSyncing(true);
        if (force) setPaused(false);
      }

      let firstError: string | null = null;
      let offline = false;
      let retryAt: number | null = null;
      let blocked = false;

      try {
        for (const id of targets) {
          const result = await syncGame(store, id, t, { force });
          if (result.error) {
            firstError ??= result.error;
            offline ||= result.offline;
            if (result.retryAfterMs !== null) {
              retryAt =
                retryAt === null
                  ? Date.now() + result.retryAfterMs
                  : Math.min(retryAt, Date.now() + result.retryAfterMs);
            } else {
              // 401/403/404 need the user, not a silent retry every second.
              blocked = true;
            }
            if (result.offline) break;
          }
        }
        if (mounted.current) {
          setError(firstError);
          setFailureOffline(offline);
          setPaused(blocked);
        }
      } finally {
        inFlight.current = false;
        if (mounted.current) {
          setSyncing(false);
          if (retryAt !== null) {
            // Show the countdown immediately; refresh confirms it from meta.
            setCounts((current) => ({ ...current, retryAt }));
          }
        }
        await refresh();
        if (typeof window !== "undefined") {
          window.dispatchEvent(new Event("olb-sync-complete"));
        }
      }
    },
    [gameId, refresh, t],
  );

  useEffect(() => {
    const handleOnline = () => {
      setOnline(true);
      setPaused(false);
      void runSync();
    };
    const handleOffline = () => setOnline(false);
    const handleLocalChange = () => void refresh();
    const handleSync = () => void refresh();
    // Discarding a terminal event removes what paused the outbox; drain the
    // events that were queued behind it without waiting for a manual sync.
    const handleResume = () => {
      setPaused(false);
      setError(null);
      void runSync(true);
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    window.addEventListener("olb-local-change", handleLocalChange);
    window.addEventListener("olb-sync-complete", handleSync);
    window.addEventListener(SYNC_RESUME_EVENT, handleResume);

    // Defer the first drain so the effect only subscribes; the timeout also
    // keeps the React compiler from treating the call as a synchronous render
    // update.
    const initial = window.setTimeout(() => void runSync(), 0);

    return () => {
      window.clearTimeout(initial);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("olb-local-change", handleLocalChange);
      window.removeEventListener("olb-sync-complete", handleSync);
      window.removeEventListener(SYNC_RESUME_EVENT, handleResume);
    };
  }, [refresh, runSync]);

  // The stored backoff is the schedule; repainting the countdown does not
  // cause requests. An explicit button or reconnecting clears the pause.
  useEffect(() => {
    if (!online || syncing || paused || counts.pending === 0) return;
    const delay = Math.max(0, (counts.retryAt ?? Date.now()) - Date.now());
    const timer = window.setTimeout(() => void runSync(), Math.min(delay, 60_000));
    return () => window.clearTimeout(timer);
  }, [counts, online, paused, runSync, syncing]);

  const offline = !online || failureOffline;
  const pendingLabel = t(
    counts.pending === 1 ? "scorer.sync.pending.one" : "scorer.sync.pending.other",
    { count: counts.pending },
  );
  const failedLabel = t(
    counts.failed === 1 ? "scorer.sync.failed.one" : "scorer.sync.failed.other",
    { count: counts.failed },
  );
  const seconds =
    counts.retryAt === null
      ? 0
      : Math.max(0, Math.ceil((counts.retryAt - now) / 1000));

  const label = syncing
    ? t("scorer.sync.syncing")
    : counts.failed > 0
      ? failedLabel
      : offline
        ? t("scorer.sync.offline", { pending: pendingLabel })
        : counts.pending > 0
          ? seconds > 0
            ? t("scorer.sync.backoff", { seconds, pending: pendingLabel })
            : pendingLabel
          : t("scorer.sync.upToDate", {
              events: t("scorer.sync.events", { count: counts.total }),
            });

  const tone =
    counts.failed > 0 || offline
      ? "text-accent"
      : seconds > 0
        ? "text-ink"
        : undefined;

  return (
    <div className="flex flex-wrap items-center justify-between gap-space-sm">
      <div className="min-w-0">
        <p
          aria-live="polite"
          className="flex items-center gap-space-sm font-label-caps text-label-caps uppercase text-ink-muted"
        >
          <span
            aria-hidden
            className={`inline-block h-2 w-2 shrink-0 ${
              counts.failed > 0 || offline
                ? "bg-accent"
                : seconds > 0
                  ? "bg-gold"
                  : "bg-ink"
            }`}
          />
          <span className={tone}>{label}</span>
        </p>
        {error ? (
          <p role="status" className="mt-space-xs font-body text-body-sm text-ink-muted">
            {error}
          </p>
        ) : null}
      </div>
      <button
        type="button"
        onClick={() => void runSync(true)}
        disabled={syncing}
        className="inline-flex min-h-12 items-center justify-center rounded-none border border-line-strong px-space-md font-label-caps text-label-caps uppercase text-ink hover:border-accent hover:text-accent disabled:opacity-60"
      >
        {t("scorer.sync.button")}
      </button>
    </div>
  );
}
