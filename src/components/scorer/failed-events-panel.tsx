"use client";

import { useCallback, useEffect, useState } from "react";
import { useI18n } from "@/components/i18n-provider";
import { SYNC_RESUME_EVENT } from "@/lib/scorer/config";
import { localStore } from "@/lib/scorer/store";
import { syncGame } from "@/lib/scorer/sync";
import { exportGameForSupport } from "@/lib/scorer/transfer";
import type { StoredEvent } from "@/lib/scorer/types";

export interface FailedEventsPanelProps {
  gameId: string;
  /** Re-read the game after a discard so the projection updates. */
  onResolved?: () => void;
}

/**
 * Terminal outbox entries. A 400/409/413 event never retries by itself; the
 * scorer must see the server reason and decide: retry it after a server-side
 * fix, discard it locally (appending a local-only void amendment) or export
 * the game for support.
 */
export function FailedEventsPanel({ gameId, onResolved }: FailedEventsPanelProps) {
  const { t } = useI18n();
  const [failed, setFailed] = useState<StoredEvent[]>([]);
  const [lastLocalSeq, setLastLocalSeq] = useState(-1);
  const [open, setOpen] = useState<number | null>(null);
  const [confirming, setConfirming] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const store = localStore();
      const [entries, all] = await Promise.all([
        store.failedEvents(gameId),
        store.listEvents(gameId),
      ]);
      setFailed(entries);
      setLastLocalSeq(
        all.reduce((max, entry) => Math.max(max, entry.localSeq), -1),
      );
    } catch {
      setFailed([]);
      setLastLocalSeq(-1);
    }
  }, [gameId]);

  useEffect(() => {
    const initial = window.setTimeout(() => void refresh(), 0);
    const handler = () => void refresh();
    window.addEventListener("olb-sync-complete", handler);
    window.addEventListener("olb-local-change", handler);
    return () => {
      window.clearTimeout(initial);
      window.removeEventListener("olb-sync-complete", handler);
      window.removeEventListener("olb-local-change", handler);
    };
  }, [refresh]);

  async function discard(localSeq: number) {
    setBusy(true);
    setMessage(null);
    try {
      const result = await localStore().discardFailedEvent(gameId, localSeq);
      setConfirming(null);
      setOpen(null);
      setMessage(
        result.voided
          ? t("scorer.failed.discardedVoided")
          : t("scorer.failed.discarded"),
      );
      await refresh();
      window.dispatchEvent(new Event("olb-local-change"));
      window.dispatchEvent(new Event("olb-sync-complete"));
      window.dispatchEvent(new Event(SYNC_RESUME_EVENT));
      onResolved?.();
    } catch {
      setMessage(t("scorer.failed.discardError"));
    } finally {
      setBusy(false);
    }
  }

  async function retry(localSeq: number) {
    setBusy(true);
    setMessage(null);
    try {
      const store = localStore();
      await store.retryFailedEvent(gameId, localSeq);
      await refresh();
      window.dispatchEvent(new Event("olb-local-change"));
      window.dispatchEvent(new Event(SYNC_RESUME_EVENT));
      setMessage(t("scorer.failed.retrying"));
      await syncGame(store, gameId, t, { force: true });
      await refresh();
      window.dispatchEvent(new Event("olb-sync-complete"));
      onResolved?.();
    } catch {
      setMessage(t("scorer.failed.retryError"));
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  async function exportSupport() {
    setBusy(true);
    setMessage(null);
    try {
      const bundle = await exportGameForSupport(gameId);
      if (!bundle) throw new Error("missing");
      const blob = new Blob([JSON.stringify(bundle, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `olb-${gameId}-soporte.json`;
      anchor.click();
      URL.revokeObjectURL(url);
      setMessage(t("scorer.failed.exported"));
    } catch {
      setMessage(t("scorer.failed.exportError"));
    } finally {
      setBusy(false);
    }
  }

  if (failed.length === 0) {
    return message ? (
      <p role="status" className="font-body text-body-sm text-ink-muted">
        {message}
      </p>
    ) : null;
  }

  return (
    <section
      aria-labelledby="scorer-failed-title"
      className="border border-accent bg-accent-soft px-space-md py-space-md"
    >
      <h2
        id="scorer-failed-title"
        className="font-display text-headline-sm text-ink"
      >
        {t(
          failed.length === 1
            ? "scorer.failed.title.one"
            : "scorer.failed.title.other",
          { count: failed.length },
        )}
      </h2>
      <p className="mt-space-xs font-body text-body-sm text-ink-muted">
        {t("scorer.failed.intro")}
      </p>

      <ul className="mt-space-md divide-y divide-line border-y border-line">
        {failed.map((entry) => {
          const isOpen = open === entry.localSeq;
          const isConfirming = confirming === entry.localSeq;
          const later = entry.localSeq < lastLocalSeq;

          return (
            <li key={entry.localSeq} className="py-space-sm">
              <div className="flex flex-wrap items-start justify-between gap-space-sm">
                <div className="min-w-0">
                  <p className="font-label-caps text-label-caps uppercase text-ink-muted">
                    {t("scorer.failed.eventSeq", { seq: entry.localSeq })}
                  </p>
                  <p className="font-body text-body-md text-ink">
                    {entry.failure?.message ??
                      t("scorer.failed.noReason")}
                  </p>
                  {entry.failure?.serverMessage ? (
                    <p className="mt-space-xs break-words font-body text-body-sm text-ink-muted">
                      {t("scorer.failed.serverMessage", {
                        message: entry.failure.serverMessage,
                      })}
                    </p>
                  ) : null}
                  {entry.failure ? (
                    <p className="mt-space-xs font-body text-body-sm text-ink-muted">
                      {t("scorer.failed.http", {
                        status: entry.failure.status,
                        time: entry.failure.at,
                      })}
                    </p>
                  ) : null}
                </div>
                <div className="flex shrink-0 flex-wrap gap-space-xs">
                  <button
                    type="button"
                    onClick={() => setOpen(isOpen ? null : entry.localSeq)}
                    className="border border-line-strong bg-surface-raised px-space-sm py-1 font-label-caps text-label-caps uppercase text-ink"
                  >
                    {t(isOpen ? "scorer.failed.hide" : "scorer.failed.view")}
                  </button>
                  <button
                    type="button"
                    onClick={() => void retry(entry.localSeq)}
                    disabled={busy}
                    className="border border-line-strong bg-surface-raised px-space-sm py-1 font-label-caps text-label-caps uppercase text-ink disabled:opacity-60"
                  >
                    {t("scorer.failed.retry")}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setConfirming(isConfirming ? null : entry.localSeq)
                    }
                    disabled={busy}
                    className="border border-line-strong bg-surface-raised px-space-sm py-1 font-label-caps text-label-caps uppercase text-accent disabled:opacity-60"
                  >
                    {t("scorer.failed.discard")}
                  </button>
                </div>
              </div>

              {isOpen ? (
                <pre className="mt-space-sm max-h-64 overflow-auto border border-line bg-surface-low p-space-sm font-body text-body-sm text-ink">
                  {JSON.stringify(entry.event, null, 2)}
                </pre>
              ) : null}

              {isConfirming ? (
                <div className="mt-space-sm border border-line-strong bg-surface-raised p-space-sm">
                  <p className="font-body text-body-sm text-ink">
                    {later
                      ? t("scorer.failed.confirmVoided")
                      : t("scorer.failed.confirm")}
                  </p>
                  <div className="mt-space-sm flex flex-wrap gap-space-xs">
                    <button
                      type="button"
                      onClick={() => void discard(entry.localSeq)}
                      disabled={busy}
                      className="border border-accent bg-accent px-space-sm py-1 font-label-caps text-label-caps uppercase text-surface disabled:opacity-60"
                    >
                      {t("scorer.failed.confirmAction")}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirming(null)}
                      disabled={busy}
                      className="border border-line-strong px-space-sm py-1 font-label-caps text-label-caps uppercase text-ink disabled:opacity-60"
                    >
                      {t("scorer.failed.cancel")}
                    </button>
                  </div>
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>

      <div className="mt-space-md flex flex-wrap items-center gap-space-sm">
        <button
          type="button"
          onClick={() => void exportSupport()}
          disabled={busy}
          className="border border-line-strong bg-surface-raised px-space-sm py-1 font-label-caps text-label-caps uppercase text-ink disabled:opacity-60"
        >
          {t("scorer.failed.export")}
        </button>
        {message ? (
          <p role="status" className="font-body text-body-sm text-ink-muted">
            {message}
          </p>
        ) : null}
      </div>
    </section>
  );
}
